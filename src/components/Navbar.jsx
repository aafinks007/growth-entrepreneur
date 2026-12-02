import { Link, useLocation } from 'react-router-dom';
import { m as motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { getSetting, getSettingCached } from '../lib/siteSettings';

const Navbar = () => {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showBusinesses, setShowBusinesses] = useState(() => getSettingCached('show_businesses', true) !== false);
  const [showClients, setShowClients] = useState(() => getSettingCached('show_clients', true) !== false);

  useEffect(() => {
    getSetting('show_businesses', true).then((v) => setShowBusinesses(v !== false));
    getSetting('show_clients', true).then((v) => setShowClients(v !== false));
  }, []);

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Skills', path: '/skills' },
    { name: 'Projects', path: '/projects' },
    ...(showClients ? [{ name: 'Clients', path: '/clients' }] : []),
    ...(showBusinesses ? [{ name: 'Businesses', path: '/businesses' }] : []),
    { name: 'Contact', path: '/contact' }
  ];

  return (
    <nav>
      <div className="nav-content">
        <Link to="/" className="logo">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <img src="/aafin-logo.webp" alt="Aafin K S Logo" className="nav-logo" width="80" height="80" fetchPriority="high" decoding="async" />
          </motion.div>
        </Link>
        
        <button 
          className="mobile-menu-btn"
          aria-label="Toggle menu"
          aria-expanded={isMobileMenuOpen}
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? <X size={30} /> : <Menu size={30} />}
        </button>

        <ul className={`nav-links ${isMobileMenuOpen ? 'mobile-active' : ''}`}>
          {navLinks.map((link, index) => (
            <motion.li
              key={link.name}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <Link
                to={link.path}
                className={location.pathname === link.path ? 'active' : ''}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {link.name}
              </Link>
            </motion.li>
          ))}
        </ul>
      </div>
    </nav>
  );
};

export default Navbar;
