import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import './index.css'
import App from './App.tsx'
import { Guard } from './Guard.tsx'
import { framedByAnotherSite } from './lib/frame.ts'

const root = document.getElementById('root')!

if (framedByAnotherSite()) {
  // GitHub Pages can't send X-Frame-Options or CSP frame-ancestors, so refuse
  // to render inside another site's frame (clickjacking defence).
  const a = Object.assign(document.createElement('a'), { href: window.location.href, target: '_top', rel: 'noopener', textContent: 'Open the Risk Register in its own tab' })
  root.replaceChildren(a)
} else {
  createRoot(root).render(
    <StrictMode>
      <Guard>
        <App />
      </Guard>
    </StrictMode>,
  )
}
