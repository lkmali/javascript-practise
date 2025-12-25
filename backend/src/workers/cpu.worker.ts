// CPU-intensive worker thread - counts primes up to limit
import { parentPort, workerData } from "worker_threads"

function countPrimes(limit: number): number {
  let count = 0
  for (let i = 2; i <= limit; i++) {
    let isPrime = true
    for (let j = 2; j * j <= i; j++) {
      if (i % j === 0) {
        isPrime = false
        break
      }
    }
    if (isPrime) count++
  }
  return count
}

const { limit } = workerData
const primeCount = countPrimes(limit)
parentPort?.postMessage({ limit, primeCount })
