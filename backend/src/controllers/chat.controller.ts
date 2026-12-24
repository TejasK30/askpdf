import { ChatGoogleGenerativeAI } from "@langchain/google-genai"
import { Request, Response } from "express"
import { getGeminiEmbeddings } from "../utils/embeddings"
import { getVectoreStore } from "../utils/vectorstore"

/**
 * Handles chat requests using Gemini 2.0 Flash model.
 *
 * Flow:
 * - Extract user query
 * - Generate embeddings
 * - Retrieve relevant context from vector store
 * - Pass context and user query to Gemini model
 * - Return model-generated response to client
 */

export const chat = async (req: Request, res: Response): Promise<any> => {
  try {
    const { userQuery } = req.body

    if (
      typeof userQuery !== "string" ||
      userQuery.trim().length === 0 ||
      userQuery.length > 4000
    ) {
      return res.status(400).json({ message: "Invalid user query." })
    }
    const query = userQuery.trim()

    // Initialize Gemini model
    const model = new ChatGoogleGenerativeAI({
      apiKey: process.env.GOOGLE_API_KEY!,
      model: process.env.GEMINI_CHAT_MODEL!,
    })

    // Get embeddings
    const embeddings = getGeminiEmbeddings()

    // initialize a vector store from QDRANT
    const vectorStore = await getVectoreStore(embeddings)

    // find top-k relevant documents
    const retriever = vectorStore.asRetriever({ k: 2 })

    // Retrieve top matching documents based on user query
    const docs = await retriever.invoke(query)

    // extract page content from the retrieved documents
    const context = docs.map((doc) => doc.pageContent)

    // prompt model with context and user query
    const response = await model.invoke([
      [
        "system",
        `You are an AI assistant that answers questions strictly based on the provided PDF context.

        INSTRUCTIONS:
        - Use ONLY the information from the provided context.
        - Do NOT use outside knowledge.
        - If the answer is not in the context, say:
          "I could not find this information in the provided document."
        - Be concise and accurate.
        - If possible, quote or reference relevant parts of the context.
        - Do not make up information.
        - If the question is unclear, ask for clarification.

        CONTEXT:
        ${context.join("\n\n")}
        `,
      ],
      ["user", query],
    ])

    const answer =
      typeof response.content === "string"
        ? response.content
        : response.content
            .map((part) =>
              typeof part === "string"
                ? part
                : "text" in part && typeof part.text === "string"
                  ? part.text
                  : "",
            )
            .join("")

    return res.status(200).json({ answer })
  } catch (error) {
    // error handling
    console.error("Chat route error:", error)
    return res.status(500).json({
      message: "Something went wrong please try again later.",
    })
  }
}
