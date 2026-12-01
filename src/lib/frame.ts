/** True when this page is loaded inside a frame owned by a different origin. */
export function framedByAnotherSite(): boolean {
  if (window.self === window.top) return false
  try {
    // Same-origin parents are readable; a cross-origin parent throws.
    return window.top!.location.origin !== window.location.origin
  } catch {
    return true
  }
}
