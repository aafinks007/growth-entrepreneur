import { Link } from 'react-router-dom';
import { useTitle } from '../lib/useTitle';

const NotFound = () => {
  useTitle('Page not found');
  return (
    <div style={{ paddingTop: 'clamp(110px, 18vw, 140px)', minHeight: '70vh' }}>
      <section className="container" style={{ textAlign: 'center', maxWidth: '560px' }}>
        <p style={{ color: 'var(--accent)', fontWeight: 700, letterSpacing: '0.08em', margin: '0 0 0.5rem' }}>404</p>
        <h1 style={{ fontSize: 'clamp(1.8rem, 7vw, 2.6rem)', margin: '0 0 1rem' }}>This page doesn&apos;t exist</h1>
        <p style={{ color: 'var(--text-secondary)', margin: '0 0 2rem', lineHeight: 1.6 }}>
          The link may be old or mistyped. Here are the best places to start.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/" className="btn btn-primary" style={{ minHeight: '48px', display: 'inline-flex', alignItems: 'center' }}>Home</Link>
          <Link to="/projects" className="btn" style={{ minHeight: '48px', display: 'inline-flex', alignItems: 'center', background: 'rgba(255,255,255,0.08)', color: '#fff', border: '1px solid rgba(255,255,255,0.2)' }}>Projects</Link>
          <Link to="/skills" className="btn" style={{ minHeight: '48px', display: 'inline-flex', alignItems: 'center', background: 'rgba(255,255,255,0.08)', color: '#fff', border: '1px solid rgba(255,255,255,0.2)' }}>Skills</Link>
        </div>
      </section>
    </div>
  );
};

export default NotFound;
