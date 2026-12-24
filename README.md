# AskPDF

AskPDF is a full-stack Retrieval-Augmented Generation (RAG) application that lets a user upload a PDF and ask questions about its contents.

## How it works

1. The Next.js frontend sends the PDF to the Express backend.
2. Multer stores the PDF in `backend/uploads/`.
3. The upload endpoint adds a processing job to BullMQ.
4. The worker loads the PDF, creates Gemini embeddings, and stores the document vectors in Qdrant.
5. The chat endpoint embeds a user's question, retrieves relevant PDF content from Qdrant, and sends that context to Gemini.
6. Valkey provides the Redis-compatible queue used by BullMQ.

## Architecture

```text
Browser
  |
  | Next.js :3000
  v
Express API :5001 (host) / :5000 (container)
  |
  +-- BullMQ --> Valkey :6379 --> PDF worker
  |
  +-- Qdrant :6333
  |
  +-- Google Gemini API
```

## Tech stack

- Frontend: Next.js 15, React 19, Tailwind CSS, TypeScript
- Backend: Node.js, Express, TypeScript, Multer
- PDF processing: LangChain PDFLoader
- Queue: BullMQ and Valkey
- Vector database: Qdrant
- AI: Google Gemini chat and embedding models
- Package manager: pnpm

## Prerequisites

For the Compose setup, install:

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) with the Linux engine running
- A Google Gemini API key

Check Docker is available:

```powershell
docker --version
docker compose version
```

## Start the whole project with Docker Compose

Docker Compose starts the Next.js frontend, Express API, PDF worker, Valkey queue, and Qdrant vector database together. From the project root, create the backend environment file if you do not already have one:

```powershell
if (!(Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
```

Edit `backend/.env` and set your Google API key and Gemini model names. Then build and start the application:

```powershell
docker compose up --build
```

Open `http://localhost:3000` (or `http://127.0.0.1:3000`). The API is available at `http://localhost:5001`, and the Qdrant dashboard is at `http://localhost:6333/dashboard`.

To run in the background, use `docker compose up --build -d`. View service status and logs with `docker compose ps` and `docker compose logs -f`. Stop the services with `docker compose down`; named volumes preserve uploaded files and database data. To also delete that data, use `docker compose down -v`.

The web app is exposed on localhost port `3000`; the API defaults to `5001` to avoid conflicts with common local services. Set `API_PORT` to choose another host port. Qdrant and Valkey ports can be changed through `QDRANT_PORT`, `QDRANT_GRPC_PORT`, and `VALKEY_PORT`.

## Use the application

1. Click the PDF upload button.
2. Select a PDF smaller than 100 MB.
3. Wait until the upload is acknowledged.
4. Wait for the worker to finish embedding and indexing the PDF.
5. Ask a question in the chat input.

The upload and chat endpoints are:

- `POST /upload` with multipart field name `file`
- `POST /chat` with JSON body `{ "userQuery": "your question" }`

Example chat request:

```powershell
Invoke-RestMethod `
  -Method Post `
  -Uri http://localhost:5001/chat `
  -ContentType "application/json" `
  -Body '{"userQuery":"What is this PDF about?"}'
```

## Project structure

```text
askpdf/
|-- docker-compose.yml
|-- backend/
|   |-- .env.example
|   |-- package.json
|   |-- uploads/
|   `-- src/
|       |-- app.ts
|       |-- worker.ts
|       |-- config/
|       |-- controllers/
|       `-- utils/
`-- frontend/
    |-- package.json
    `-- src/
        |-- app/
        |-- components/
        `-- lib/
```

## Development scripts

### Backend

```powershell
pnpm dev      # Start Express API
pnpm worker   # Start the PDF processing worker
```

### Frontend

```powershell
pnpm dev      # Start development server
pnpm build    # Create a production build
pnpm start    # Start the production build
```

## Troubleshooting

### Docker Desktop is not reachable

Start Docker Desktop and wait until the Linux engine is running, then retry:

```powershell
docker info
docker compose up -d
```

### Port already in use

Check whether another process is using a required port:

```powershell
netstat -ano | findstr ":3000"
netstat -ano | findstr ":5000"
netstat -ano | findstr ":5001"
netstat -ano | findstr ":6333"
netstat -ano | findstr ":6379"
```

Stop the conflicting process or change the port in the application configuration.

### Qdrant collection is missing

The backend uses the existing Qdrant collection named `askpdf`. If collection creation is not available yet, create it from the Qdrant dashboard or API before uploading a PDF.

The collection's vector dimensions must match the selected Gemini embedding model.

### Gemini API error

Confirm that:

- `GOOGLE_API_KEY` is set in `backend/.env`
- the key is valid
- `GEMINI_CHAT_MODEL` names a model available to the key
- `GEMINI_EMBEDDING_MODEL` names a supported embedding model
- the API quota is not exhausted

### Worker does not process uploads

Verify all of these:

- Docker services are running
- Valkey is reachable on port `6379`
- `backend/.env` exists
- the `worker` Compose service is running (`docker compose ps`)
- Qdrant is reachable on port `6333`
- the `askpdf` collection exists

## Known implementation issues

The current implementation is a working prototype and needs the following fixes for reliable use:

- The backend still needs automated integration tests for upload, worker, retrieval, and chat flows.
- Uploaded files and chat history are not isolated by user or document.

## Before production use

Add or improve:

- Authentication and per-user document isolation
- Upload progress and job-status reporting in the frontend
- Automated tests for upload, worker, retrieval, and chat flows
- A production Docker setup
