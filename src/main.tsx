import { StrictMode, startTransition } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/global.css'
import App from './App'

// A page cached from before a deploy asks for 3D files the deploy replaced. Reload once to pick up the new page,
// rather than leaving the car missing; the flag stops a loop if the files are truly unreachable.
window.addEventListener('vite:preloadError', (e) => {
  if (sessionStorage.getItem('m4-reloaded')) return
  sessionStorage.setItem('m4-reloaded', '1')
  e.preventDefault()
  location.reload()
})

// render as a transition, so React builds the page in short slices and the browser stays responsive meanwhile
startTransition(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
