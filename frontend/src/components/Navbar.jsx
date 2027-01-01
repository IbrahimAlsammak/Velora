import { Link, NavLink, useLocation } from 'react-router-dom'
import Logo from './Logo.jsx'
import { useAuth } from '../context/useAuth.js'
import { useCart } from '../context/useCart.js'

// NavLink knows which page you're on: that link keeps its thin line underneath (see .nav-link in index.css).
// Hover: the line slides in from the middle.
const linkClass = ({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`

export default function Navbar() {
  const { count } = useCart()
  // Home page: the menu sits ON the banner background (see-through, white writing, white logo)
  const onHome = useLocation().pathname === '/'
  const { user, isAdmin } = useAuth() // isAdmin = true only when YOU are logged in as admin

  return (
    <header className={onHome ? 'site-header-over site-header-dark text-champagne' : 'site-header'}>
      <nav className="mx-auto max-w-6xl flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-4 lg:gap-6">
          <Link to="/" className="min-w-0">
            {/* If the menu needs the room (small phones), the logo shrinks instead of sliding under it */}
            <Logo tone={onHome ? 'light' : 'dark'} className="h-9 w-auto max-w-full sm:h-12" />
          </Link>
        </div>
        {/* Smaller gaps on phones + no wrapping, so every link (e.g. "Log in") stays on one line */}
        <ul className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-xs tracking-wider uppercase min-[400px]:gap-3 sm:gap-6 sm:text-sm">
          {/* On phones the logo already links home, so "Home" is hidden there */}
          <li className="hidden sm:block"><NavLink to="/" end className={linkClass}>Home</NavLink></li>
          <li><NavLink to="/shop" className={linkClass}>Shop</NavLink></li>
          <li><NavLink to="/contact" className={linkClass}>Contact</NavLink></li>
          {/* Only visible to a logged-in admin - customers never see this link */}
          {isAdmin && (
            <li>
              <Link to="/admin" className={`rounded-full border px-2 py-1 transition-colors duration-300 sm:px-3 ${onHome
                ? 'border-blush/60 text-blush hover:border-rose hover:bg-rose hover:text-mulberry-dark'
                : 'border-mulberry/40 hover:border-mulberry hover:bg-mulberry hover:text-cream'}`}>
                Admin
              </Link>
            </li>
          )}
          {/* On phones an admin has the Admin button instead, so "Account" is hidden there to keep room for the logo */}
          <li className={isAdmin ? 'hidden sm:block' : undefined}>
            <NavLink to={user ? '/account' : '/login'} className={linkClass}>
              {user ? 'Account' : 'Log in'}
            </NavLink>
          </li>
          <li>
            <NavLink to="/cart" className={({ isActive }) => `group flex items-center gap-2 ${isActive ? 'nav-link-active' : ''}`}>
              <span className="nav-link">Bag</span>
              <span className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs transition-colors duration-300 ${onHome
                ? 'bg-blush text-mulberry-dark group-hover:bg-rose' : 'bg-mulberry text-cream group-hover:bg-mulberry-dark'}`}>
                {count}
              </span>
            </NavLink>
          </li>
        </ul>
      </nav>
    </header>
  )
}
