export function card(ms) {
  const frame = Math.floor((ms * 30000) / 1001 / 1000)
  const frames = frame % 30
  const seconds = Math.floor(frame / 30) % 60
  const minutes = Math.floor(frame / 1800) % 60
  const hours = Math.floor(frame / 108000)
  const pad = (value) => String(value).padStart(2, '0')
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}:${pad(frames)}`
}
