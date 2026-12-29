import { controls } from './input'
import { createRoot } from 'react-dom/client'
import '@fontsource/lilita-one'
import '@fontsource-variable/fredoka'
import './index.css'
import App from './App'
import { boot } from './save'
controls()
boot()
createRoot(document.getElementById('root')!).render(<App />)
