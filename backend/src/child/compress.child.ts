import fs from "fs"
import { file } from "pdfkit"
import zlib from "zlib"

process.on("message", ({ file }: { file: string }) => {
  const compressed = `${file}.gz`
  fs.createReadStream(file)
    .pipe(zlib.createGzip())
    .pipe(fs.createWriteStream(compressed))
    .on("finish", () => {
      process.send?.(compressed)
    })
})
