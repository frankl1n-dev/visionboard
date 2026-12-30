export function download(blob: Blob, extension: string) {
  const now = new Date()
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `visionboard-${date}.${extension}`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
