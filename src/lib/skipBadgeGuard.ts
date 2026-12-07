/**
 * Neutraliza o selo "criado com o Skip" injetado pela plataforma.
 *
 * O selo é criado em runtime pelo script da plataforma (goskip.dev/skip.js, carregado no
 * index.html e marcado @skip-protected), fora do React — por isso não dá para removê-lo por
 * componente. Este módulo roda cedo, varre o body procurando um elemento fixo cujo texto
 * mencione o Skip (link/banner de branding que não é conteúdo do app) e o remove; um
 * MutationObserver cobre o caso de a plataforma reinjetar depois (troca de rota, etc.).
 *
 * A remoção definitiva é o toggle "Esconder Selo Skip" nas Configurações do projeto no painel
 * da Skip (com suporte aqui como garantia extra caso o toggle não esteja ativo).
 */
const BADGE_PATTERN = /criad[oa]\s+com\s+(o\s+)?skip|made\s+with\s+skip|powered\s+by\s+skip/i

/** Elementos de app/controle que nunca devem ser considerados selo, mesmo que casem o texto. */
const IGNORED_TAGS = new Set(['script', 'style', 'noscript', 'template', 'title', 'meta', 'link'])

function isFixedPosition(el: Element): boolean {
  try {
    return getComputedStyle(el).position === 'fixed'
  } catch {
    return false
  }
}

function looksLikeSkipBadge(el: Element): boolean {
  if (IGNORED_TAGS.has(el.tagName.toLowerCase())) return false
  if (el.id === 'root' || el.closest('#root')) return false
  if ((el as HTMLElement).dataset?.skipImageLoadingOverlay !== undefined) return false
  if (el.textContent && BADGE_PATTERN.test(el.textContent) && isFixedPosition(el)) return true
  // Link de branding ancorado ao body com aria-label/título de atribuição à Skip.
  const attrs = `${el.getAttribute('aria-label') ?? ''} ${el.getAttribute('title') ?? ''}`
  return (
    el.tagName.toLowerCase() === 'a' &&
    BADGE_PATTERN.test(attrs) &&
    el.parentElement === document.body
  )
}

function removeBadges(root: ParentNode) {
  if (!(root instanceof Element) && root !== document) return
  const scope = root instanceof Element ? [root] : Array.from(document.body?.children ?? [])
  for (const el of scope) {
    if (looksLikeSkipBadge(el)) {
      el.remove()
    }
  }
}

export function initSkipBadgeGuard() {
  if (typeof window === 'undefined' || typeof MutationObserver === 'undefined') return

  removeBadges(document)

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          removeBadges(node as Element)
        }
      }
    }
  })
  observer.observe(document.body, { childList: true, subtree: true })
}
