import { useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { m as motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Target, Users, CalendarDays, Palette, BarChart3, MessageCircle, X } from 'lucide-react';
import strategies from '../data/contentStrategies.json';
import OptImg from '../components/OptImg';
import { useTitle } from '../lib/useTitle';

const WHATSAPP_LINK = 'https://wa.me/97470294134';

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-40px' },
  transition: { duration: 0.5 },
};

const SectionTitle = ({ icon: Icon, children }) => (
  <h2 className="cs-h2">
    {Icon && <Icon size={22} aria-hidden="true" />}
    {children}
  </h2>
);

// Horizontal, swipeable row of posters (snaps on phones)
const PosterRow = ({ posters, onOpen }) => (
  <div className="cs-posters" role="list">
    {posters.map((p) => (
      <button key={p.src} type="button" role="listitem" className="cs-poster" onClick={() => onOpen(p)} aria-label={`Open ${p.alt}`}>
        <OptImg src={p.src} widths={[256, 640]} sizes="(max-width: 600px) 62vw, 220px" alt={p.alt} />
      </button>
    ))}
  </div>
);

const Lightbox = ({ poster, onClose }) => (
  <AnimatePresence>
    {poster && (
      <motion.div
        className="cs-lightbox"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <button type="button" className="cs-lightbox-close" onClick={onClose} aria-label="Close">
          <X size={28} />
        </button>
        <OptImg src={poster.src} width={1280} loading="eager" alt={poster.alt} onClick={(e) => e.stopPropagation()} />
      </motion.div>
    )}
  </AnimatePresence>
);

const Gallery = ({ data, open }) => (
  <>
    {data.groups.map((g) => (
      <motion.section key={g.name} className="cs-section" {...fadeUp}>
        <h2 className="cs-h2">
          {g.name} <span className="cs-count">{g.examples.length}</span>
        </h2>
        <div className="cs-grid">
          {g.examples.map((p) => (
            <button key={p.src} type="button" className="cs-poster cs-poster--grid" onClick={() => open(p)} aria-label={`Open ${p.alt}`}>
              <OptImg src={p.src} widths={[256, 640]} sizes="(max-width: 600px) 46vw, 240px" alt={p.alt} />
            </button>
          ))}
        </div>
      </motion.section>
    ))}
  </>
);

const CaseStudy = () => {
  const { slug } = useParams();
  const [poster, setPoster] = useState(null);
  const data = strategies.find((s) => s.slug === slug);
  useTitle(data?.cardTitle || data?.brand);
  if (!data) return <Navigate to="/projects/content-strategy" replace />;

  const posterCount = data.type === 'gallery'
    ? data.groups.reduce((n, g) => n + g.examples.length, 0)
    : data.pillars.reduce((n, p) => n + p.examples.length, 0);

  return (
    <div className="cs-page">
      <section className="container cs-container">
        <Link to="/projects/content-strategy" className="cs-back">
          <ArrowLeft size={18} aria-hidden="true" /> Content Strategy
        </Link>

        {/* Hero */}
        <motion.header className="cs-hero" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="cs-hero-text">
            <span className="cs-kicker">{data.type === 'gallery' ? 'Creative work' : 'Content strategy'} · {data.brand}</span>
            <h1 className="cs-h1">{data.title}</h1>
            <p className="cs-lead">{data.summary}</p>
            {posterCount > 0 && <span className="cs-pill">{posterCount} real posters inside</span>}
          </div>
          <div className="cs-hero-img">
            <OptImg src={data.cover} widths={[640, 960]} sizes="(max-width: 800px) 90vw, 380px" loading="eager" fetchPriority="high" alt={`${data.brand} poster`} />
          </div>
        </motion.header>

        {data.type === 'gallery' ? (
          <Gallery data={data} open={setPoster} />
        ) : (
          <>
            {/* Quick facts */}
            <motion.dl className="cs-facts" {...fadeUp}>
              {data.facts.map(([k, v]) => (
                <div key={k} className="cs-fact">
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </motion.dl>

            {/* Challenge & goal */}
            <motion.section className="cs-section cs-two" {...fadeUp}>
              <div className="cs-card">
                <h3 className="cs-h3">The challenge</h3>
                <p>{data.challenge}</p>
              </div>
              <div className="cs-card cs-card--accent">
                <h3 className="cs-h3"><Target size={18} aria-hidden="true" /> The goal</h3>
                <p>{data.goal}</p>
              </div>
            </motion.section>

            {/* Audience */}
            <motion.section className="cs-section" {...fadeUp}>
              <SectionTitle icon={Users}>Who we talk to</SectionTitle>
              <div className="cs-audience">
                {data.audiences.map(([name, desc]) => (
                  <div key={name} className="cs-card">
                    <h3 className="cs-h3">{name}</h3>
                    <p>{desc}</p>
                  </div>
                ))}
              </div>
            </motion.section>

            {/* Content mix */}
            <motion.section className="cs-section" {...fadeUp}>
              <SectionTitle>Content pillars & mix</SectionTitle>
              <div className="cs-mix" aria-hidden="true">
                {data.pillars.map((p, i) => (
                  <span key={p.name} style={{ flexGrow: p.share, background: `hsl(${217 + i * 28} 85% ${58 - i * 4}%)` }} />
                ))}
              </div>
              <div className="cs-pillars">
                {data.pillars.map((p, i) => (
                  <article key={p.name} className="cs-pillar">
                    <div className="cs-pillar-head">
                      <span className="cs-dot" style={{ background: `hsl(${217 + i * 28} 85% ${58 - i * 4}%)` }} />
                      <h3 className="cs-h3">{p.name}</h3>
                      <span className="cs-share">{p.share}%</span>
                    </div>
                    <p>{p.why}</p>
                    {p.examples.length > 0 && <PosterRow posters={p.examples} onOpen={setPoster} />}
                  </article>
                ))}
              </div>
            </motion.section>

            {/* Weekly rhythm */}
            <motion.section className="cs-section" {...fadeUp}>
              <SectionTitle icon={CalendarDays}>Weekly rhythm</SectionTitle>
              <ol className="cs-week">
                {data.week.map(([day, what]) => (
                  <li key={day}>
                    <span className="cs-day">{day}</span>
                    <span>{what}</span>
                  </li>
                ))}
              </ol>
            </motion.section>

            {/* Funnel */}
            <motion.section className="cs-section" {...fadeUp}>
              <SectionTitle>How each post leads to a sale</SectionTitle>
              <ol className="cs-funnel">
                {data.funnel.map(([stage, desc], i) => (
                  <li key={stage} style={{ '--w': `${100 - i * 8}%` }}>
                    <strong>{stage}</strong>
                    <span>{desc}</span>
                  </li>
                ))}
              </ol>
            </motion.section>

            {/* Design system */}
            <motion.section className="cs-section" {...fadeUp}>
              <SectionTitle icon={Palette}>Visual system</SectionTitle>
              <div className="cs-swatches">
                {data.design.colors.map((c) => (
                  <span key={c} className="cs-swatch" style={{ background: c }} title={c} />
                ))}
              </div>
              <ul className="cs-list">
                {data.design.rules.map((r) => <li key={r}>{r}</li>)}
              </ul>
            </motion.section>

            {/* KPIs */}
            <motion.section className="cs-section" {...fadeUp}>
              <SectionTitle icon={BarChart3}>What I measure</SectionTitle>
              <div className="cs-kpis">
                {data.kpis.map((k) => <span key={k}>{k}</span>)}
              </div>
            </motion.section>
          </>
        )}

        {/* CTA */}
        <motion.section className="cs-cta" {...fadeUp}>
          <h2>Want a content strategy like this?</h2>
          <p>I plan it, design it and track what works.</p>
          <div className="cs-cta-buttons">
            <a href={WHATSAPP_LINK} target="_blank" rel="noreferrer" className="btn btn-primary cs-btn">
              <MessageCircle size={18} aria-hidden="true" /> WhatsApp me
            </a>
            <Link to="/contact" className="btn cs-btn cs-btn--ghost">Contact</Link>
          </div>
        </motion.section>
      </section>

      <Lightbox poster={poster} onClose={() => setPoster(null)} />
    </div>
  );
};

export default CaseStudy;
