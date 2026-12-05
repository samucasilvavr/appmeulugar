/*
 * Gera os PNGs de identidade visual do AppMeuLugar:
 *   - public/icon-1024.png      (1024x1024, fundo opaco, cantos retos)
 *   - public/splash-1242x2688.png (1242x2688, fundo sólido com logo centralizada)
 *
 * Uso manual:  npm run assets
 * No build de produção o vite.config.ts chama generateAssets() antes de
 * copiar public/ para dist/.
 *
 * Cores derivadas do tema do app (src/main.css):
 *   --primary             hsl(222.2 84% 4.9%)  -> #020817 (azul-marinho quase preto)
 *   --primary-foreground  hsl(210 40% 98%)     -> #f8fafc (branco levemente frio)
 *   Acento "corretor" usado na UI (emerald-600) -> #059669
 */
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PUBLIC_DIR = path.join(root, 'public')

const BRAND_BG = '#020817' // --primary
const BRAND_FG = '#f8fafc' // --primary-foreground
const BRAND_ACCENT = '#059669' // emerald-600 (corretor)
const MUTED_ON_DARK = '#94a3b8' // slate-400 (tagline)
const FONT_STACK = 'DejaVu Sans, Liberation Sans, Noto Sans, FreeSans, Helvetica, Arial, sans-serif'

/**
 * Marca gráfica: azulejo arredondado claro com casa (telhado + corpo +
 * porta verde) — deriva do ícone de Home do header do app.
 * Retorna um fragmento SVG posicionado no ponto (cx, cy) central do azulejo.
 */
export function brandMark(cx, cy, s) {
  const tileR = s * 0.233
  const roofHalf = s * 0.38
  const apexY = cy - s * 0.333
  const eaveY = cy + s * 0.0833
  const bodyHalf = s * 0.286
  const bodyTop = cy + s * 0.033
  const bodyBottom = cy + s * 0.333
  const doorHalf = s * 0.0833
  const doorTop = cy + s * 0.15
  const doorRx = s * 0.0233
  const knobR = s * 0.0233
  const knobY = cy + s * 0.225
  return `
  <rect x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" rx="${tileR}" fill="${BRAND_FG}"/>
  <polygon points="${cx},${apexY} ${cx + roofHalf},${eaveY} ${cx - roofHalf},${eaveY}" fill="${BRAND_BG}" stroke="${BRAND_BG}" stroke-width="${s * 0.02}" stroke-linejoin="round"/>
  <rect x="${cx - bodyHalf}" y="${bodyTop}" width="${bodyHalf * 2}" height="${bodyBottom - bodyTop}" fill="${BRAND_BG}"/>
  <rect x="${cx - doorHalf}" y="${doorTop}" width="${doorHalf * 2}" height="${bodyBottom - doorTop}" rx="${doorRx}" fill="${BRAND_ACCENT}"/>
  <circle cx="${cx}" cy="${knobY}" r="${knobR}" fill="${BRAND_FG}"/>`
}

/** Ícone do app: 1024x1024, fundo opaco --primary, bordas retas. */
export function iconSvg() {
  return `<svg width="1024" height="1024" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
  <rect width="1024" height="1024" fill="${BRAND_BG}"/>
  ${brandMark(512, 450, 600)}
  <text x="512" y="900" text-anchor="middle" font-family="${FONT_STACK}" font-size="112" font-weight="bold" fill="${BRAND_FG}">AppMeuLugar</text>
</svg>`
}

/** Splash: 1242x2688, fundo sólido --primary com marca + nome centralizados. */
export function splashSvg() {
  return `<svg width="1242" height="2688" viewBox="0 0 1242 2688" xmlns="http://www.w3.org/2000/svg">
  <rect width="1242" height="2688" fill="${BRAND_BG}"/>
  ${brandMark(621, 1200, 560)}
  <text x="621" y="1690" text-anchor="middle" font-family="${FONT_STACK}" font-size="140" font-weight="bold" fill="${BRAND_FG}">AppMeuLugar</text>
  <text x="621" y="1800" text-anchor="middle" font-family="${FONT_STACK}" font-size="56" fill="${MUTED_ON_DARK}">Encontre o seu lugar.</text>
</svg>`
}

/** Converte o SVG em PNG opaco com dimensões exatas. */
async function renderPng(svg, width, height) {
  return sharp(Buffer.from(svg))
    .resize(width, height, { fit: 'fill' })
    .flatten({ background: BRAND_BG })
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toBuffer()
}

/** Valida dimensões, opacidade, fundo e presença de arte/texto renderizado. */
async function verifyPng(buffer, file, { width, height, textRegion }) {
  const meta = await sharp(buffer).metadata()
  if (meta.width !== width || meta.height !== height) {
    throw new Error(`${file}: dimensões ${meta.width}x${meta.height}, esperado ${width}x${height}`)
  }
  if (meta.hasAlpha) {
    throw new Error(`${file}: PNG contém canal alfa — fundo deve ser opaco`)
  }

  // Canto da imagem: deve ser exatamente o fundo da marca (bordas retas,
  // nada transparente nem arredondado).
  const corner = await sharp(buffer).extract({ left: 0, top: 0, width: 4, height: 4 }).stats()
  const bgRgb = [2, 8, 23] // #020817
  for (let i = 0; i < 3; i++) {
    if (Math.abs(corner.channels[i].mean - bgRgb[i]) > 2) {
      throw new Error(
        `${file}: canto da imagem não é o fundo da marca (média RGB ${corner.channels
          .slice(0, 3)
          .map((c) => c.mean.toFixed(1))})`,
      )
    }
  }

  // Região do texto/nome: precisa ter variância (fonte renderizou de fato).
  const region = await sharp(buffer).extract(textRegion).stats()
  const maxStdev = Math.max(...region.channels.slice(0, 3).map((c) => c.stdev))
  if (maxStdev < 4) {
    throw new Error(
      `${file}: texto não foi renderizado (stdev ${maxStdev.toFixed(2)} na região do nome — fonte ausente?)`,
    )
  }
}

/** Gera e valida os dois PNGs em public/. */
export async function generateAssets({ log = console.log } = {}) {
  const targets = [
    {
      svg: iconSvg(),
      file: 'icon-1024.png',
      width: 1024,
      height: 1024,
      textRegion: { left: 120, top: 800, width: 784, height: 140 },
    },
    {
      svg: splashSvg(),
      file: 'splash-1242x2688.png',
      width: 1242,
      height: 2688,
      textRegion: { left: 120, top: 1560, width: 1002, height: 260 },
    },
  ]

  for (const t of targets) {
    const png = await renderPng(t.svg, t.width, t.height)
    await verifyPng(png, t.file, t)
    const out = path.join(PUBLIC_DIR, t.file)
    await sharp(png).toFile(out)
    log(`OK: public/${t.file} (${t.width}x${t.height}, RGB opaco)`)
  }
}

// Execução direta: npm run assets
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  generateAssets().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
