import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// BrowserRouter：アドレスバーの URL を見張って、URL が変わったことをアプリ全体に知らせる係
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* App 全体を BrowserRouter で包むと、App の中のどこでも「今の URL」を使えるようになる */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
