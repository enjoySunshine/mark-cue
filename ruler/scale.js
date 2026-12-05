export function scale(ms) {
  const frame = Math.floor(ms * 30000 / 1001 / 1000)
  const frames = frame % 30
  const seconds = Math.floor(frame / 30) % 60
  const minutes = Math.floor(frame / (30 * 60)) % 60
  const hours = Math.floor(frame / (30 * 60 * 60))
  const pad = (value) => String(value).padStart(2, '0')
  return {
    text: `${pad(hours)}:${pad(minutes)}:${pad(seconds)}:${pad(frames)}`,
    x: frame * 4
  }
}
