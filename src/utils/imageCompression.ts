export const MAX_IMAGE_BYTES = 800 * 1024 // 800 KB

export interface CompressedImageFileResult {
  file: File
  previewUrl: string
  originalBytes: number
  compressedBytes: number
  width: number
  height: number
}

const INITIAL_MAX_DIMENSION = 1600
const MIN_DIMENSION = 160
const QUALITY_STEPS = [0.88, 0.78, 0.68, 0.56, 0.44, 0.34]
const SCALE_STEPS = [1, 0.75, 0.56, 0.42, 0.3, 0.2]

/** Format a byte count into a human-readable B / KB / MB string. */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  return `${(kb / 1024).toFixed(2)} MB`
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()

    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(img)
    }

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพนี้ได้'))
    }

    img.src = objectUrl
  })
}

function renderScaledCanvas(
  img: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('เบราว์เซอร์ไม่รองรับการประมวลผลรูปภาพผ่าน Canvas')
  }

  // Fill white before drawing so transparent PNG/WebP areas stay clean in JPEG output.
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, targetWidth, targetHeight)
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight)
  return canvas
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('ไม่สามารถแปลงไฟล์รูปภาพเป็น JPEG ได้'))
          return
        }
        resolve(blob)
      },
      'image/jpeg',
      quality,
    )
  })
}

/**
 * Compress and resize an uploaded image File into a JPEG File
 * whose byte size does not exceed maxBytes (default: 800 KB) for Supabase Storage upload.
 */
export async function compressImageToFile(
  file: File,
  maxBytes: number = MAX_IMAGE_BYTES,
): Promise<CompressedImageFileResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('กรุณาเลือกไฟล์รูปภาพเท่านั้น (เช่น JPG, PNG, WebP)')
  }

  const img = await loadImageElement(file)
  const naturalW = img.naturalWidth || img.width
  const naturalH = img.naturalHeight || img.height

  if (naturalW <= 0 || naturalH <= 0) {
    throw new Error('ไม่พบขนาดของรูปภาพที่เลือก')
  }

  const longestSide = Math.max(naturalW, naturalH)
  const initialRatio = longestSide > INITIAL_MAX_DIMENSION ? INITIAL_MAX_DIMENSION / longestSide : 1
  const baseWidth = Math.max(1, Math.round(naturalW * initialRatio))
  const baseHeight = Math.max(1, Math.round(naturalH * initialRatio))
  const baseName = file.name.replace(/\.[^.]+$/, '') || 'student-photo'

  for (const scale of SCALE_STEPS) {
    const width = Math.max(1, Math.round(baseWidth * scale))
    const height = Math.max(1, Math.round(baseHeight * scale))
    if (scale < 1 && Math.max(width, height) < MIN_DIMENSION) {
      break
    }

    const canvas = renderScaledCanvas(img, width, height)

    for (const quality of QUALITY_STEPS) {
      const blob = await canvasToJpegBlob(canvas, quality)
      if (blob.size <= maxBytes) {
        const compressedFile = new File([blob], `${baseName}.jpg`, {
          type: 'image/jpeg',
          lastModified: Date.now(),
        })
        return {
          file: compressedFile,
          previewUrl: URL.createObjectURL(compressedFile),
          originalBytes: file.size,
          compressedBytes: compressedFile.size,
          width,
          height,
        }
      }
    }
  }

  throw new Error(
    `ไม่สามารถลดขนาดรูปภาพให้ต่ำกว่า ${Math.round(maxBytes / 1024)} KB ได้ กรุณาเลือกรูปภาพที่มีความละเอียดน้อยลง`,
  )
}
