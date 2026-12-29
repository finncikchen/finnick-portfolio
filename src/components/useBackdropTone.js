import { useEffect, useState } from 'react'

// What sits behind a floating pill right now, 'dark' or 'light', so its glass can follow the page.
const images = new Map()
function imageLuma(img) {
  if (!img.complete || !img.naturalWidth) return null
  if (images.has(img.currentSrc)) return images.get(img.currentSrc)
  let luma = null
  try {
    const c = document.createElement('canvas'); c.width = c.height = 8
    const g = c.getContext('2d', { willReadFrequently: true })
    g.drawImage(img, 0, 0, 8, 8)
    const d = g.getImageData(0, 0, 8, 8).data
    let sum = 0, solid = 0
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; solid += a; sum += a * (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) }
    if (solid > 45) luma = sum / solid / 255
  } catch { /* unreadable image: look at what is behind it */ }
  images.set(img.currentSrc, luma)
  return luma
}
function colorLuma(text) {
  const m = text.match(/rgba?\(([^)]+)\)/)
  if (!m) return null
  const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number)
  return a < 0.5 ? null : (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
}
function lumaBehind(el) {
  const box = el.getBoundingClientRect()
  for (const node of document.elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)) {
    if (node.closest('.glass')) continue
    const style = getComputedStyle(node)
    if (Number(style.opacity) < 0.5) continue
    const luma = node.tagName === 'IMG' ? imageLuma(node) : colorLuma(style.backgroundColor) ?? colorLuma(style.backgroundImage)
    if (luma !== null) return luma
  }
  return null
}

export default function useBackdropTone(ref, key) {
  const [tone, setTone] = useState('dark')
  useEffect(() => {
    let timer = 0
    const read = () => {
      timer = 0
      const luma = ref.current && lumaBehind(ref.current)
      // the gap between the two thresholds keeps it from flickering over mid tones
      if (luma != null) setTone(t => (luma > 0.6 ? 'light' : luma < 0.45 ? 'dark' : t))
    }
    const queue = () => { if (!timer) timer = setTimeout(read, 90) }
    read()
    const settle = [setTimeout(read, 400), setTimeout(read, 1500)]
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    window.addEventListener('load', queue)
    return () => {
      clearTimeout(timer); settle.forEach(clearTimeout)
      window.removeEventListener('scroll', queue); window.removeEventListener('resize', queue); window.removeEventListener('load', queue)
    }
  }, [ref, key])
  return tone
}
