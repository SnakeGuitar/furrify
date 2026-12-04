import { createRoot } from 'react-dom/client'
import { App } from './App'
import { observeRuntime } from './events'
import './style.css'

observeRuntime()
createRoot(document.getElementById('root')!).render(<App />)
