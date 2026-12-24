import "dotenv/config"
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf"
import { Worker } from "bullmq"
import { getQueueConnection } from "./config/queue.config"
import { getGeminiEmbeddings } from "./utils/embeddings"
import { getVectoreStore } from "./utils/vectorstore"

interface UploadJobData {
  filename: string
  path: string
}

const worker = new Worker<UploadJobData>(
  "file-upload-queue",
  async (job) => {
    const loader = new PDFLoader(job.data.path)
    const docs = await loader.load()
    if (docs.length === 0) {
      throw new Error(`No text could be extracted from ${job.data.filename}.`)
    }

    const embeddings = getGeminiEmbeddings()
    const vectorStore = await getVectoreStore(embeddings)
    await vectorStore.addDocuments(docs)
    console.log(`Indexed ${docs.length} pages from ${job.data.filename}.`)
  },
  {
    concurrency: 2,
    connection: getQueueConnection(),
  },
)

worker.on("failed", (job, error) => {
  console.error(`PDF processing job ${job?.id ?? "unknown"} failed:`, error)
})

worker.on("error", (error) => {
  console.error("PDF worker connection error:", error)
})
