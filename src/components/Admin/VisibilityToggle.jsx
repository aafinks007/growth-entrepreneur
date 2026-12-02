import { useEffect, useState } from 'react';
import { getSetting, setSetting } from '../../lib/siteSettings';

// ON/OFF switch for showing a section on the public website (stored in the `settings` table)
const VisibilityToggle = ({ settingKey, title, onText = 'Visible on the website.', offText = 'Hidden from the website.' }) => {
  const [on, setOn] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getSetting(settingKey, true).then((v) => setOn(v !== false));
    const sync = (e) => { if (e.detail?.key === settingKey) setOn(e.detail.value); };
    window.addEventListener('site-setting', sync);
    return () => window.removeEventListener('site-setting', sync);
  }, [settingKey]);

  const toggle = async () => {
    const next = !on;
    setSaving(true);
    try {
      await setSetting(settingKey, next);
      setOn(next);
      window.dispatchEvent(new CustomEvent('site-setting', { detail: { key: settingKey, value: next } }));
    } catch (err) {
      alert('Could not save setting: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', background: 'rgba(255,255,255,0.05)', padding: '1rem 1.25rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', marginBottom: '1.5rem' }}>
      <div>
        <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{title}</h3>
        <p style={{ margin: '0.25rem 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{on ? onText : offText}</p>
      </div>
      <button
        type="button"
        onClick={toggle}
        disabled={saving}
        aria-pressed={on}
        style={{ minWidth: '96px', minHeight: '44px', padding: '0.6rem 1.2rem', borderRadius: '999px', border: 'none', cursor: 'pointer', fontWeight: 600, color: '#fff', background: on ? '#16a34a' : 'rgba(255,255,255,0.15)', opacity: saving ? 0.6 : 1 }}
      >
        {saving ? 'Saving...' : on ? 'ON' : 'OFF'}
      </button>
    </div>
  );
};

export default VisibilityToggle;
