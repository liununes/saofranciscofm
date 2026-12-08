import { Menu, X } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useState } from 'react';

const RadioHeader = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();


  const navLinks = [
    { to: '/', label: 'Início' },
    { to: '/sobre', label: 'Sobre' },
    { to: '/#noticias', label: 'Notícias' },
    { to: '/programacao', label: 'Programação' },
    { to: '/#contato', label: 'Contato' },
  ];

  const handleNavClick = (e: React.MouseEvent, link: { to: string }) => {
    if (link.to.includes('#')) {
      const hash = link.to.split('#')[1];
      if (location.pathname === '/') {
        e.preventDefault();
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }
    }
    setMenuOpen(false);
  };

  return (
    <header className="radio-header gradient-primary sticky top-0 z-50">
      <div className="radio-header__inner container mx-auto flex items-center justify-between py-3 px-4">
        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-5">
          {navLinks.map(link => (
            <Link key={link.to} to={link.to} onClick={e => handleNavClick(e, link)} className="text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors font-medium">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden p-2 rounded-lg bg-primary-foreground/10 hover:bg-primary-foreground/20 text-primary-foreground">
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="md:hidden border-t border-primary-foreground/10 px-4 py-3 space-y-2">
          {navLinks.map(link => (
            <Link key={link.to} to={link.to} onClick={e => handleNavClick(e, link)} className="block text-sm text-primary-foreground/80 hover:text-primary-foreground py-1">
              {link.label}
            </Link>
          ))}

        </nav>
      )}
    </header>
  );
};

export default RadioHeader;
