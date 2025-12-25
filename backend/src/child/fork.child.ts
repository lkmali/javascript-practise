// Fork child process - communicates via IPC (Inter-Process Communication)
process.on("message", (msg: { number: number }) => {
  const result = msg.number * 2
  process.send!({ original: msg.number, doubled: result })
})
