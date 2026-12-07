import { StrictMode, startTransition } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/global.css'
import App from './App'

// render as a transition, so React builds the page in short slices and the browser stays responsive meanwhile
startTransition(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
