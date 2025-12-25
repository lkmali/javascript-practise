import express, { Request, Response } from "express"
import fs from "fs"
import path from "path"
import { Transform, TransformCallback } from "stream"
import Busboy from "busboy"
import { Worker } from "worker_threads"
import { exec, spawn, fork } from "child_process"
import AWS from "aws-sdk"

/* ================= CUSTOM TRANSFORM STREAM ================= */

class UpperCaseTransform extends Transform {
  _transform(chunk: Buffer, _encoding: string, callback: TransformCallback) {
    this.push(chunk.toString().toUpperCase())
    callback()
  }
}

const app = express()
const uploadDir = path.join(process.cwd(), "uploads")

app.use(express.json())
app.post("/upload", (req: Request, res: Response) => {
  const busboy = Busboy({ headers: req.headers })

  busboy.on("file", (_name, file, info) => {
    const savePath = path.join(uploadDir, info.filename)
    const writeStream = fs.createWriteStream(savePath)

    let uploaded = 0
    file.on("data", (chunk: Buffer) => {
      uploaded += chunk.length
      console.log(`⬆ Uploaded ${uploaded} bytes`)
    })

    file.pipe(writeStream)
  })

  busboy.on("finish", () => {
    res.json({ message: "File uploaded using stream" })
  })

  req.pipe(busboy)
})

app.get("/download/:file", (req: Request, res: Response) => {
  const filePath = path.join(uploadDir, req.params.file)
  const readStream = fs.createReadStream(filePath)

  res.setHeader("Content-Disposition", "attachment")
  readStream.pipe(res)
})

app.post("/generate-pdf", async (_req: Request, res: Response) => {
  const child = fork(path.join(__dirname, "child/fork.child.ts"))
  child.send({ message: "" })
  const worker = new Worker(path.join(__dirname, "workers/pdf.worker.js"), {
    workerData: { text: "Huge PDF generated via Worker Thread" },
  })

  worker.on("message", (pdfPath: string) => {
    // Child process for compression
    const child = fork(path.join(__dirname, "child/compress.child.js"))

    child.send({ file: pdfPath })

    child.on("message", async (compressedPath: string) => {
      await uploadToS3(compressedPath)
      res.json({ status: "PDF generated & uploaded to S3" })
    })
  })
})

/* ================= CHILD PROCESS EXAMPLES ================= */

// exec - runs command in shell, buffers output
app.get("/child/exec", (_req: Request, res: Response) => {
  exec("node -v", (err, stdout) => {
    if (err) {
      return res.status(500).json({ error: err.message })
    }
    res.json({ output: stdout.trim() })
  })
})

// spawn - streaming output (better for large data)
app.get("/child/spawn", (_req: Request, res: Response) => {
  const ls = spawn("ls", ["-l"])
  let output = ""

  ls.stdout.on("data", (d: Buffer) => (output += d.toString()))
  ls.stderr.on("data", (d: Buffer) => (output += d.toString()))
  ls.on("close", () => res.send(output))
})

// fork - creates new Node.js process with IPC channel
app.get("/child/fork", (_req: Request, res: Response) => {
  const child = fork(path.join(__dirname, "child/fork.child.js"))
  child.send({ number: 21 })

  child.on("message", (msg) => {
    res.json(msg)
    child.kill()
  })
})

/* ================= WORKER THREAD EXAMPLE ================= */

app.get("/worker", async (_req: Request, res: Response) => {
  const worker = new Worker(path.join(__dirname, "workers/cpu.worker.js"), {
    workerData: { limit: 5e7 },
  })

  worker.on("message", (data) => res.json({ result: data }))
  worker.on("error", (err: any) => res.status(500).json({ error: err.message }))
})

/* ================= STREAM EXAMPLES ================= */

// File stream (download)
app.get("/stream/file", (_req: Request, res: Response) => {
  const filePath = path.join(process.cwd(), "files/bigfile.txt")
  const readStream = fs.createReadStream(filePath)
  readStream.on("error", () => res.status(404).send("File not found"))
  readStream.pipe(res)
})

// Transform stream - converts to uppercase
app.get("/stream/transform", (_req: Request, res: Response) => {
  const filePath = path.join(process.cwd(), "files/bigfile.txt")
  const readable = fs.createReadStream(filePath)
  const transform = new UpperCaseTransform()
  readable.on("error", () => res.status(404).send("File not found"))
  readable.pipe(transform).pipe(res)
})

// Readable → Writable
app.get("/stream/write", (_req: Request, res: Response) => {
  const filePath = path.join(process.cwd(), "files/output.txt")
  const writeStream = fs.createWriteStream(filePath)
  writeStream.write("Hello Stream\n")
  writeStream.end()
  writeStream.on("finish", () => res.send("Written using Writable Stream"))
  writeStream.on("error", (err) => res.status(500).json({ error: err.message }))
})

/* ================= S3 STREAM UPLOAD ================= */

const s3 = new AWS.S3({ region: "ap-south-1" })

function uploadToS3(filePath: string) {
  const stream = fs.createReadStream(filePath)

  return s3
    .upload({
      Bucket: "your-bucket-name",
      Key: path.basename(filePath),
      Body: stream,
    })
    .promise()
}

app.listen(3000, () => console.log("🚀 Express TS server running on port 3000"))
