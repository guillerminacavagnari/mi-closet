import { HashRouter, Route, Routes } from 'react-router-dom'
import { StoreProvider, useStore } from './lib/store'
import Layout from './components/Layout'
import Login from './pages/Login'
import Closet from './pages/Closet'
import Probador from './pages/Probador'
import Inspirame from './pages/Inspirame'
import Favoritos from './pages/Favoritos'
import Muneca from './pages/Muneca'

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
