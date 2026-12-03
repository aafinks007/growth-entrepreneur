import { m as motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import skills from '../data/servicesDetails.json';
import { useTitle } from '../lib/useTitle';

const ICONS = {
  'Web Development & AI': '🌐',
  'Performance Marketing': '📈',
  SEO: '🔍',
  'Content & Branding': '🎬',
};

// Group skills by category, keeping the order they appear in the data file
const groups = skills.reduce((acc, s) => {
  (acc[s.category] = acc[s.category] || []).push(s);
  return acc;
}, {});

const Skills = () => {
  useTitle('Skills');
  return (
    <div style={{ paddingTop: 'clamp(110px, 18vw, 140px)' }}>
      <section className="container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          style={{ textAlign: 'center', marginBottom: 'clamp(2rem, 6vw, 4rem)' }}
        >
          <h1 style={{ marginBottom: '1rem' }}>My Skills</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 'clamp(1rem, 3.5vw, 1.2rem)', maxWidth: '640px', margin: '0 auto' }}>
            Hands-on expertise across digital marketing, web development, SEO and content, built through years of real
            campaigns and projects for brands in Qatar and the GCC. Tap any skill to see what I do and the results it delivers.
          </p>
        </motion.div>

        <div className="services-grid">
          {Object.entries(groups).map(([category, items], index) => (
            <motion.div
              key={category}
              className="glass-panel"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
            >
              <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>{ICONS[category] || '⭐'}</div>
              <h3 style={{ marginBottom: '1rem', color: 'var(--accent)' }}>{category}</h3>
              <ul className="skill-list">
                {items.map((item) => (
                  <li key={item.slug}>
                    <Link to={`/skills/${item.slug}`} className="skill-link">
                      <span>{item.name}</span>
                      <ChevronRight size={18} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Skills;
