/**
 * Extrae las opciones / variantes de un producto si existen.
 * Retorna { hasOptions: boolean, isMultiple: boolean, options: Array<{ id, name, image, stock }> }
 */
export function parseProductOptions(val) {
  if (!val) return { hasOptions: false, isMultiple: false, options: [] }
  if (typeof val === 'object' && val !== null) {
    const isMult = Boolean(val.is_multiple ?? (val.has_options || val.hasOptions))
    const opts = Array.isArray(val.options) ? val.options : []
    return {
      hasOptions: isMult,
      isMultiple: isMult,
      options: opts.map((opt, i) => ({
        id: opt.id || `opt_${i + 1}`,
        name: opt.name || `Opción ${i + 1}`,
        image: opt.image || '',
        stock: opt.stock !== null && opt.stock !== undefined ? Number(opt.stock) : null,
      })),
    }
  }
  if (typeof val === 'string') {
    const trimmed = val.trim()
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed)
        if (parsed && typeof parsed === 'object') {
          const isMult = Boolean(parsed.is_multiple ?? (parsed.has_options || parsed.hasOptions))
          const opts = Array.isArray(parsed.options) ? parsed.options : []
          return {
            hasOptions: isMult,
            isMultiple: isMult,
            options: opts.map((opt, i) => ({
              id: opt.id || `opt_${i + 1}`,
              name: opt.name || `Opción ${i + 1}`,
              image: opt.image || '',
              stock: opt.stock !== null && opt.stock !== undefined ? Number(opt.stock) : null,
            })),
          }
        }
      } catch {}
    }
  }
  return { hasOptions: false, isMultiple: false, options: [] }
}

/**
 * Extrae una lista de URLs de imágenes a partir del campo de imagen de un producto.
 * Soporta arrays, JSON strings, URLs individuales y objetos de variantes.
 */
export function parseProductImages(val) {
  if (!val) return []
  if (Array.isArray(val)) return val.filter(Boolean)
  if (typeof val === 'object' && val !== null) {
    if (Array.isArray(val.images) && val.images.length > 0) {
      return val.images.filter(Boolean)
    }
    if (Array.isArray(val.options) && val.options.length > 0) {
      return val.options.map((o) => o.image).filter(Boolean)
    }
  }
  if (typeof val === 'string') {
    const trimmed = val.trim()
    if (!trimmed) return []
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed)
        if (Array.isArray(parsed.images) && parsed.images.length > 0) {
          return parsed.images.filter(Boolean)
        }
        if (Array.isArray(parsed.options) && parsed.options.length > 0) {
          return parsed.options.map((o) => o.image).filter(Boolean)
        }
      } catch {}
    }
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed)
        if (Array.isArray(parsed)) return parsed.filter(Boolean)
      } catch {}
    }
    return [trimmed]
  }
  return []
}

export function resolveRawImage(rawInput) {
  if (!rawInput) return ''
  if (Array.isArray(rawInput)) {
    return resolveRawImage(rawInput[0])
  }
  if (typeof rawInput === 'object' && rawInput !== null) {
    if (rawInput.image) return resolveRawImage(rawInput.image)
    if (Array.isArray(rawInput.images) && rawInput.images.length > 0) return resolveRawImage(rawInput.images[0])
    if (Array.isArray(rawInput.options) && rawInput.options.length > 0) return resolveRawImage(rawInput.options[0].image)
  }
  if (typeof rawInput === 'string') {
    const trimmedUrl = rawInput.trim()
    if (!trimmedUrl) return ''
    if (trimmedUrl.startsWith('{') && trimmedUrl.endsWith('}')) {
      try {
        const parsedValue = JSON.parse(trimmedUrl)
        if (parsedValue.image) return resolveRawImage(parsedValue.image)
        if (Array.isArray(parsedValue.images) && parsedValue.images.length > 0) return resolveRawImage(parsedValue.images[0])
        if (Array.isArray(parsedValue.options) && parsedValue.options.length > 0) return resolveRawImage(parsedValue.options[0].image)
      } catch {}
    }
    if (trimmedUrl.startsWith('[') && trimmedUrl.endsWith(']')) {
      try {
        const parsedValue = JSON.parse(trimmedUrl)
        if (Array.isArray(parsedValue) && parsedValue.length > 0) {
          return resolveRawImage(parsedValue[0])
        }
      } catch {}
    }
    if (trimmedUrl.startsWith('/api/img') && trimmedUrl.includes('src=')) {
      const srcMatch = trimmedUrl.match(/src=([^&]+)/)
      if (srcMatch) return decodeURIComponent(srcMatch[1])
    }
    return trimmedUrl
  }
  return ''
}

export function resolveImage(rawInput) {
  const directUrl = resolveRawImage(rawInput)
  if (!directUrl) return ''
  if (
    directUrl.startsWith('/') ||
    directUrl.startsWith('data:') ||
    directUrl.startsWith('blob:') ||
    directUrl.startsWith('https://wsrv.nl/')
  ) {
    return directUrl
  }
  if (!/^https?:\/\//i.test(directUrl)) {
    return directUrl
  }
  if (/\.(mp4|webm|mov|m4v|ogg|svg|ico)(\?|$)/i.test(directUrl) || directUrl.includes('/hero-videos/')) {
    return directUrl
  }
  return `https://wsrv.nl/?url=${encodeURIComponent(directUrl)}&output=webp`
}

export async function waitForImageReady(imageUrl, maxAttempts = 2, delayMs = 400) {
  const directUrl = resolveRawImage(imageUrl)
  if (!directUrl) return false

  for (let attemptIndex = 0; attemptIndex < maxAttempts; attemptIndex++) {
    const separator = directUrl.includes('?') ? '&' : '?'
    const probeUrl = `${directUrl}${separator}t=${Date.now()}`
    const abortController = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timeoutHandle = abortController
      ? setTimeout(() => abortController.abort(), 2500)
      : null

    let probeCompleted = false
    try {
      await fetch(probeUrl, {
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-store',
        signal: abortController ? abortController.signal : undefined,
      })
      probeCompleted = true
    } catch {
      probeCompleted = false
    } finally {
      if (timeoutHandle) clearTimeout(timeoutHandle)
    }

    if (probeCompleted) return true
    await new Promise((resolveDelay) => setTimeout(resolveDelay, delayMs))
  }

  return false
}

let cachedCanvasWebpSupport = null

function supportsCanvasWebPEncoding() {
  if (cachedCanvasWebpSupport !== null) return cachedCanvasWebpSupport
  if (typeof document === 'undefined') {
    cachedCanvasWebpSupport = false
    return false
  }
  const testCanvas = document.createElement('canvas')
  testCanvas.width = 1
  testCanvas.height = 1
  try {
    const encodedDataUrl = testCanvas.toDataURL('image/webp')
    cachedCanvasWebpSupport =
      typeof encodedDataUrl === 'string' && encodedDataUrl.startsWith('data:image/webp')
  } catch {
    cachedCanvasWebpSupport = false
  } finally {
    testCanvas.width = 0
    testCanvas.height = 0
  }
  return cachedCanvasWebpSupport
}

export async function compressImageBeforeUpload(sourceFile) {
  const maxRawSizeBytes = 4 * 1024 * 1024
  const maxPixelCount = 10000000

  if (
    !sourceFile ||
    !supportsCanvasWebPEncoding() ||
    !sourceFile.type?.startsWith('image/') ||
    sourceFile.type === 'image/gif' ||
    sourceFile.type === 'image/svg+xml' ||
    sourceFile.type === 'image/webp' ||
    sourceFile.size <= 150 * 1024 ||
    sourceFile.size > maxRawSizeBytes
  ) {
    return sourceFile
  }

  let decodedSource = null
  let canvasElement = null

  try {
    let sourceWidth = 0
    let sourceHeight = 0

    if (typeof createImageBitmap === 'function') {
      decodedSource = await createImageBitmap(sourceFile)
      sourceWidth = decodedSource.width
      sourceHeight = decodedSource.height
    } else {
      const objectUrl = URL.createObjectURL(sourceFile)
      try {
        decodedSource = await new Promise((resolveImageLoad, rejectImageLoad) => {
          const tempImage = new Image()
          tempImage.onload = () => resolveImageLoad(tempImage)
          tempImage.onerror = rejectImageLoad
          tempImage.src = objectUrl
        })
        sourceWidth = decodedSource.naturalWidth || decodedSource.width
        sourceHeight = decodedSource.naturalHeight || decodedSource.height
      } finally {
        URL.revokeObjectURL(objectUrl)
      }
    }

    if (
      !sourceWidth ||
      !sourceHeight ||
      sourceWidth * sourceHeight > maxPixelCount
    ) {
      return sourceFile
    }

    canvasElement = document.createElement('canvas')
    canvasElement.width = sourceWidth
    canvasElement.height = sourceHeight
    const canvasContext = canvasElement.getContext('2d')
    if (!canvasContext) {
      return sourceFile
    }

    canvasContext.drawImage(decodedSource, 0, 0, sourceWidth, sourceHeight)

    const compressedBlob = await new Promise((resolveBlob) => {
      canvasElement.toBlob(resolveBlob, 'image/webp', 0.92)
    })

    if (
      !compressedBlob ||
      compressedBlob.type !== 'image/webp' ||
      compressedBlob.size <= 0 ||
      compressedBlob.size >= sourceFile.size
    ) {
      return sourceFile
    }

    const baseName = sourceFile.name.replace(/\.[^/.]+$/, '') || 'imagen'
    return new File([compressedBlob], `${baseName}.webp`, { type: 'image/webp' })
  } catch {
    return sourceFile
  } finally {
    if (decodedSource && typeof decodedSource.close === 'function') {
      decodedSource.close()
    }
    if (canvasElement) {
      canvasElement.width = 0
      canvasElement.height = 0
    }
  }
}
