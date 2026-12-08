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

export function resolveImage(rawInput) {
  if (!rawInput) return ''
  if (Array.isArray(rawInput)) {
    return resolveImage(rawInput[0])
  }
  if (typeof rawInput === 'object' && rawInput !== null) {
    if (rawInput.image) return resolveImage(rawInput.image)
    if (Array.isArray(rawInput.images) && rawInput.images.length > 0) return resolveImage(rawInput.images[0])
    if (Array.isArray(rawInput.options) && rawInput.options.length > 0) return resolveImage(rawInput.options[0].image)
  }
  if (typeof rawInput === 'string') {
    const trimmedUrl = rawInput.trim()
    if (!trimmedUrl) return ''
    if (trimmedUrl.startsWith('{') && trimmedUrl.endsWith('}')) {
      try {
        const parsedValue = JSON.parse(trimmedUrl)
        if (parsedValue.image) return resolveImage(parsedValue.image)
        if (Array.isArray(parsedValue.images) && parsedValue.images.length > 0) return resolveImage(parsedValue.images[0])
        if (Array.isArray(parsedValue.options) && parsedValue.options.length > 0) return resolveImage(parsedValue.options[0].image)
      } catch {}
    }
    if (trimmedUrl.startsWith('[') && trimmedUrl.endsWith(']')) {
      try {
        const parsedValue = JSON.parse(trimmedUrl)
        if (Array.isArray(parsedValue) && parsedValue.length > 0) {
          return resolveImage(parsedValue[0])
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

export async function waitForImageReady(imageUrl, maxAttempts = 8, delayMs = 700) {
  const directUrl = resolveImage(imageUrl)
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
