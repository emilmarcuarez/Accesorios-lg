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

export function resolveImage(rawInput, imageOptions = {}) {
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
  const targetWidth = imageOptions.width || 800
  const targetQuality = imageOptions.quality || 80
  return `https://wsrv.nl/?url=${encodeURIComponent(directUrl)}&w=${targetWidth}&q=${targetQuality}&output=webp&we`
}

export async function waitForImageReady(imageUrl, maxAttempts = 8, delayMs = 700) {
  const directUrl = resolveRawImage(imageUrl)
  if (!directUrl) return false

  for (let attemptIndex = 0; attemptIndex < maxAttempts; attemptIndex++) {
    const separator = directUrl.includes('?') ? '&' : '?'
    const probeUrl = `${directUrl}${separator}t=${Date.now()}`
    const imageLoaded = await new Promise((resolveProbe) => {
      const probeImage = new Image()
      probeImage.onload = () => resolveProbe(true)
      probeImage.onerror = () => resolveProbe(false)
      probeImage.src = probeUrl
    })
    if (imageLoaded) return true
    await new Promise((resolveDelay) => setTimeout(resolveDelay, delayMs))
  }

  return false
}

export async function compressImageBeforeUpload(sourceFile, maxDimension = 1400, quality = 0.82) {
  if (
    !sourceFile ||
    typeof document === 'undefined' ||
    !sourceFile.type?.startsWith('image/') ||
    sourceFile.type === 'image/gif' ||
    sourceFile.type === 'image/svg+xml' ||
    sourceFile.size <= 150 * 1024
  ) {
    return sourceFile
  }

  try {
    let decodedSource = null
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

    const maxCurrentSide = Math.max(sourceWidth, sourceHeight)
    const scaleFactor = maxCurrentSide > maxDimension ? maxDimension / maxCurrentSide : 1
    const targetWidth = Math.max(1, Math.round(sourceWidth * scaleFactor))
    const targetHeight = Math.max(1, Math.round(sourceHeight * scaleFactor))

    const canvasElement = document.createElement('canvas')
    canvasElement.width = targetWidth
    canvasElement.height = targetHeight
    const canvasContext = canvasElement.getContext('2d')
    if (!canvasContext) {
      if (typeof decodedSource.close === 'function') decodedSource.close()
      return sourceFile
    }

    canvasContext.drawImage(decodedSource, 0, 0, targetWidth, targetHeight)
    if (typeof decodedSource.close === 'function') decodedSource.close()

    const compressedBlob = await new Promise((resolveBlob) => {
      canvasElement.toBlob(resolveBlob, 'image/webp', quality)
    })

    if (!compressedBlob || compressedBlob.size >= sourceFile.size) {
      return sourceFile
    }

    const baseName = sourceFile.name.replace(/\.[^/.]+$/, '') || 'imagen'
    return new File([compressedBlob], `${baseName}.webp`, { type: 'image/webp' })
  } catch {
    return sourceFile
  }
}
