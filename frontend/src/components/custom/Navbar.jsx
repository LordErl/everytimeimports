import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { getRandomQuote } from '../../lib/quotes';
import { ShoppingBag, Menu, User } from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from '../ui/sheet';

const LOGO_URL = "https://customer-assets.emergentagent.com/job_luxury-fragrances-6/artifacts/a5jto6eo_ICONE.webp";

const NavLink = ({ to, children, onClick }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`text-xs uppercase tracking-[0.2em] transition-colors hover:text-[#d4af37] ${
        isActive ? 'text-[#d4af37]' : 'text-zinc-900'
      }`}
    >
      {children}
    </Link>
  );
};

export const Navbar = () => {
  const { cartItemCount, setCartOpen, user, logout } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const quote = useMemo(() => getRandomQuote(true), []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-white/95 backdrop-blur-md shadow-sm' : 'bg-white'
      }`}
      data-testid="navbar"
    >
      <nav className="max-w-[1600px] mx-auto px-6 md:px-12">
        <div className="flex items-center justify-between h-20 md:h-24">
          {/* Mobile Menu */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild className="md:hidden">
              <button className="p-2" data-testid="mobile-menu-button">
                <Menu className="w-5 h-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 bg-zinc-900 text-white border-none">
              <div className="flex flex-col items-center pt-8">
                <img src={LOGO_URL} alt="IE" className="w-32 h-32 mb-6" />
                <p className="text-xs text-zinc-400 italic mb-8 text-center px-4">
                  "{quote.quote}"
                  <br /><span className="text-zinc-500">– {quote.author}</span>
                </p>
              </div>
              <div className="flex flex-col gap-6 px-4">
                <NavLink to="/" onClick={() => setMobileOpen(false)}>Início</NavLink>
                <NavLink to="/catalogo" onClick={() => setMobileOpen(false)}>Catálogo</NavLink>
                <NavLink to="/catalogo?gender=feminine" onClick={() => setMobileOpen(false)}>Feminino</NavLink>
                <NavLink to="/catalogo?gender=masculine" onClick={() => setMobileOpen(false)}>Masculino</NavLink>
                <NavLink to="/catalogo?is_promotion=true" onClick={() => setMobileOpen(false)}>Promoções</NavLink>
                <div className="border-t border-zinc-800 pt-6 mt-2">
                  {user ? (
                    <>
                      <p className="text-sm text-zinc-400 mb-4">Olá, {user.name}</p>
                      <button 
                        onClick={() => { logout(); setMobileOpen(false); }}
                        className="text-xs uppercase tracking-[0.2em] text-zinc-500 hover:text-white"
                      >
                        Sair
                      </button>
                    </>
                  ) : (
                    <NavLink to="/login" onClick={() => setMobileOpen(false)}>Entrar</NavLink>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>

          {/* Logo */}
          <Link to="/" className="flex items-center gap-3" data-testid="logo">
            <img src={LOGO_URL} alt="IE" className="h-16 md:h-20" />
            <span className="hidden sm:block font-serif text-lg md:text-xl tracking-tight text-[#d4af37]">
              IMPORTSEVERYTIME
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            <NavLink to="/">Início</NavLink>
            <NavLink to="/catalogo">Catálogo</NavLink>
            <NavLink to="/catalogo?gender=feminine">Feminino</NavLink>
            <NavLink to="/catalogo?gender=masculine">Masculino</NavLink>
            <NavLink to="/catalogo?is_promotion=true">Promoções</NavLink>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-4">
            {/* User */}
            <Link 
              to={user ? "/perfil" : "/login"} 
              className="hidden md:flex p-2 hover:text-[#d4af37] transition-colors"
              data-testid="user-button"
            >
              <User className="w-5 h-5" />
            </Link>

            {/* Cart */}
            <button
              onClick={() => setCartOpen(true)}
              className="relative p-2 hover:text-[#d4af37] transition-colors"
              data-testid="cart-button"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartItemCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#d4af37] text-zinc-900 text-[10px] rounded-full flex items-center justify-center font-medium">
                  {cartItemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
