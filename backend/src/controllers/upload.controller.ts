import { Queue } from "bullmq"
import { Request, Response } from "express"
import fs from "fs/promises"
import { getQueueConnection } from "../config/queue.config"

const queue = new Queue("file-upload-queue", {
  connection: getQueueConnection(),
})

export const fileUploadController = async (
  req: Request,
  res: Response
): Promise<void> => {
  const file = req.file
  if (!file) {
    res.status(400).json({ message: "Select a PDF file to upload." })
    return
  }

  try {
    const job = await queue.add(
      "file-ready",
      { filename: file.originalname, path: file.path },
      {
        attempts: 3,
        backoff: { type: "exponential", delay: 2000 },
      },
    )

    res.status(202).json({
      message: "Upload accepted and queued for processing.",
      jobId: job.id,
    })
  } catch (error) {
    console.error("Could not queue uploaded PDF:", error)
    try {
      await fs.unlink(file.path)
    } catch (cleanupError) {
      console.error("Could not remove unqueued upload:", cleanupError)
    }
    res.status(503).json({ message: "Could not queue the PDF. Please retry." })
  }
}
