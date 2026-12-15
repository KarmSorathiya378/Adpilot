{
  const root = document.documentElement
  try { root.dataset.theme = localStorage.getItem('adpilot-theme') === 'light' ? 'light' : 'dark' }
  catch { root.dataset.theme = 'dark' }

  function syncTheme() {
    const light = root.dataset.theme === 'light'
    document.querySelector('meta[name="theme-color"]').content = light ? '#ffffff' : '#17181b'
    for (const button of document.querySelectorAll('[data-mode]')) {
      button.setAttribute('aria-pressed', button.dataset.mode === root.dataset.theme)
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelector('.theme-switch').innerHTML = `
      <button data-mode="light" title="Light theme" aria-label="Light theme">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19"/></svg>
      </button>
      <button data-mode="dark" title="Dark theme" aria-label="Dark theme">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 13A9.2 9.2 0 1 1 11 3a7 7 0 0 0 10 10Z"/></svg>
      </button>`
    syncTheme()
    for (const button of document.querySelectorAll('[data-mode]')) {
      button.onclick = () => {
        root.classList.add('switching')
        root.dataset.theme = button.dataset.mode
        syncTheme()
        try { localStorage.setItem('adpilot-theme', root.dataset.theme) } catch {}
        setTimeout(() => root.classList.remove('switching'), 320)
      }
    }
  })
}
