import cors from "cors"
import "dotenv/config"
import express, { NextFunction, Request, Response } from "express"
import path from "path"
import multer from "multer"
import { storage } from "./config/fileupload.config"
import { chat } from "./controllers/chat.controller"
import { fileUploadController } from "./controllers/upload.controller"

const app = express()

app.use(express.json())

const allowedOrigins = (
  process.env.FRONTEND_ORIGIN ??
  "http://localhost:3000,http://127.0.0.1:3000"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (
      file.mimetype !== "application/pdf" ||
      path.extname(file.originalname).toLowerCase() !== ".pdf"
    ) {
      callback(new Error("Only PDF files are allowed."))
      return
    }
    callback(null, true)
  },
})

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
)

// file upload controller
app.post("/upload", upload.single("file"), fileUploadController)

// chat route with LLM
app.post("/chat", chat)

app.get("/", (req: Request, res: Response) => {
  res.json({ message: "askpdf server" })
})

app.use(
  (
    error: unknown,
    _req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    if (res.headersSent) {
      next(error)
      return
    }

    if (error instanceof multer.MulterError) {
      const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400
      res.status(status).json({ message: error.message })
      return
    }

    if (error instanceof Error && error.message === "Only PDF files are allowed.") {
      res.status(415).json({ message: error.message })
      return
    }

    console.error("Unhandled request error:", error)
    res.status(500).json({ message: "Internal server error." })
  },
)

app.listen(5000, () => {
  console.log("Server is started on port: 5000")
})
