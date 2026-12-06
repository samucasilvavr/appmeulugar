// Compressão de imagens no cliente, antes do upload.
//
// Regra do usuário: quando o corretor insere fotos em um anúncio, elas são
// comprimidas/redimensionadas antes de salvar, mantendo o formato
// (JPG/PNG/WebP). Reduz o tamanho do anexo sem alterar o conteúdo visual.
//
// Estratégia: decodifica via createImageBitmap, desenha num canvas com a maior
// dimensão limitada a MAX_DIMENSION px e re-exporta como Blob com quality de
// JPEG/WebP (PNG com transparência é mantido PNG sem perda de qualidade extra,
// apenas redimensionado). Se a imagem já for menor que os limites, devolve o
// arquivo original sem reprocessar.

const MAX_DIMENSION = 1920
const JPEG_WEBP_QUALITY = 0.82

export interface CompressionResult {
  file: File
  originalSize: number
  compressedSize: number
}

export async function compressImage(file: File): Promise<CompressionResult> {
  const originalSize = file.size

  if (!file.type.startsWith('image/')) {
    return { file, originalSize, compressedSize: file.size }
  }

  const isPng = file.type === 'image/png'

  try {
    const bitmap = await createImageBitmap(file)
    const { width, height } = bitmap

    const needsResize = width > MAX_DIMENSION || height > MAX_DIMENSION
    // PNG sem transparência reexportada perde qualidade; comprimimos JPG/WebP
    // e PNGs grandes (que viram JPEG só se não tiverem canal alfa — checagem
    // simplificada: PNG é redimensionado e mantém formato, JPEG/WebP também
    // re-encodam com quality).
    const canReencode = !isPng || needsResize

    if (!needsResize && file.type !== 'image/jpeg' && file.type !== 'image/webp') {
      bitmap.close()
      return { file, originalSize, compressedSize: file.size }
    }

    const scale = needsResize ? MAX_DIMENSION / Math.max(width, height) : 1
    const targetW = Math.round(width * scale)
    const targetH = Math.round(height * scale)

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      bitmap.close()
      return { file, originalSize, compressedSize: file.size }
    }
    ctx.drawImage(bitmap, 0, 0, targetW, targetH)
    bitmap.close()

    if (!canReencode) {
      return { file, originalSize, compressedSize: file.size }
    }

    const outputType = isPng
      ? 'image/png'
      : file.type === 'image/webp'
        ? 'image/webp'
        : 'image/jpeg'
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputType, isPng ? undefined : JPEG_WEBP_QUALITY),
    )
    if (!blob || blob.size >= originalSize) {
      // Compressão não valeu a pena: mantém o arquivo original.
      return { file, originalSize, compressedSize: file.size }
    }

    const ext = outputType === 'image/png' ? 'png' : outputType === 'image/webp' ? 'webp' : 'jpg'
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'foto'
    const compressed = new File([blob], `${baseName}.${ext}`, { type: outputType })
    return { file: compressed, originalSize, compressedSize: compressed.size }
  } catch {
    // Navegador sem createImageBitmap ou imagem corrompida: segue com o original.
    return { file, originalSize, compressedSize: file.size }
  }
}
