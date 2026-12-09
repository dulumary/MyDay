export function watchRecordReads(load: (signal: AbortSignal) => void) {
  let controller = new AbortController()
  load(controller.signal)

  function refreshOnRestore(event: PageTransitionEvent) {
    if (!event.persisted) return
    controller.abort()
    controller = new AbortController()
    load(controller.signal)
  }

  window.addEventListener('pageshow', refreshOnRestore)
  return () => {
    controller.abort()
    window.removeEventListener('pageshow', refreshOnRestore)
  }
}
