import '@fontsource-variable/rubik'; import '@fontsource/karantina/700.css'; import '@fontsource/jetbrains-mono/400.css'; import '@fontsource/jetbrains-mono/600.css'
import './index.css'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'sonner'
import { useLocation } from './ui'
import Quiz from './Quiz'; import Dashboard from './Dashboard'
const App = () => <>{useLocation().split('?')[0].startsWith('/dashboard') ? <Dashboard /> : <Quiz />}<Toaster dir="rtl" /></>
createRoot(document.getElementById('root')).render(<App />)
