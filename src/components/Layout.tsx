import { NavLink, Outlet } from 'react-router-dom'

const TABS = [
  { to: '/', label: 'Closet', emoji: '👗' },
  { to: '/probador', label: 'Probador', emoji: '🪞' },
  { to: '/inspirame', label: 'Inspirame', emoji: '✨' },
  { to: '/wishlist', label: 'Wishlist', emoji: '🛍️' },
  { to: '/favoritos', label: 'Favs', emoji: '💖' },
  { to: '/muneca', label: 'Yo', emoji: '🎀' },
]

export default function Layout() {
  return (
    <div className="app">
      <header className="topbar">
        <h1 className="logo">
          <span>Mi</span> Closet <span className="sparkle">✦</span>
        </h1>
      </header>
      <main className="content">
        <Outlet />
      </main>
      <nav className="bottomnav">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.to === '/'} className={({ isActive }) => (isActive ? 'on' : '')}>
            <span className="nav-emoji">{t.emoji}</span>
            <span>{t.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
