import { HashRouter, Route, Routes } from 'react-router-dom'
import { StoreProvider, useStore } from './lib/store'
import Layout from './components/Layout'
import Login from './pages/Login'
import Closet from './pages/Closet'
import Probador from './pages/Probador'
import Inspirame from './pages/Inspirame'
import Favoritos from './pages/Favoritos'
import Muneca from './pages/Muneca'
import Wishlist from './pages/Wishlist'
import { SHARED_KEY } from './lib/wishlist'

// Lo que llega con "Compartir" desde Pinterest u otra app (ver share_target en vite.config.ts)
const params = new URLSearchParams(window.location.search)
if (params.has('url') || params.has('text') || params.has('title')) {
  const shared = [params.get('url'), params.get('text'), params.get('title')].filter(Boolean).join(' ')
  if (shared) sessionStorage.setItem(SHARED_KEY, shared)
  window.history.replaceState(null, '', window.location.pathname + '#/wishlist')
}

function Routed() {
  const { session, loading } = useStore()
  if (!session) {
    return loading ? <div className="splash hand">cargando tu closet… ✨</div> : <Login />
  }
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Closet />} />
        <Route path="probador" element={<Probador />} />
        <Route path="inspirame" element={<Inspirame />} />
        <Route path="favoritos" element={<Favoritos />} />
        <Route path="wishlist" element={<Wishlist />} />
        <Route path="muneca" element={<Muneca />} />
        <Route path="*" element={<Closet />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Routed />
      </HashRouter>
    </StoreProvider>
  )
}
