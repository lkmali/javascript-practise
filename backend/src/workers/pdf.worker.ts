import { parentPort, workerData } from "worker_threads"
import fs from "fs"
import path from "path"
import PDFDocument from "pdfkit"

const doc = new PDFDocument()
const filePath = path.join(
  process.cwd(),
  "generated",
  `report-${Date.now()}.pdf`
)

doc.pipe(fs.createWriteStream(filePath))
doc.fontSize(18).text(workerData.text)
doc.end()

parentPort?.postMessage(filePath)
