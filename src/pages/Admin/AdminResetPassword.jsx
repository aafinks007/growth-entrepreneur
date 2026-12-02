import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { m as motion } from 'framer-motion';
import { supabase } from '../../supabaseClient';
import PasswordInput from '../../components/PasswordInput';

// Opened from the "reset password" email link. Supabase reads the token
// from the link automatically and signs the admin in for this one step.
const AdminResetPassword = () => {
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) setReady(true);
    });
    supabase.auth.getSession().then(({ data }) => { if (data.session) setReady(true); });
    const t = setTimeout(() => setReady((r) => r || 'expired'), 6000);
    return () => { subscription.unsubscribe(); clearTimeout(t); };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError('Use at least 8 characters.');
    if (password !== confirm) return setError('The two passwords do not match.');
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) return setError(error.message);
    setDone(true);
    setTimeout(() => navigate('/admin/dashboard'), 1500);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <motion.div
        className="glass-panel"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ maxWidth: '400px', width: '100%', padding: '3rem 2rem', textAlign: 'center' }}
      >
        <h2 style={{ color: '#fff', marginBottom: '0.5rem' }}>Set New Password</h2>

        {ready === true && !done && (
          <>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>Choose a new admin password.</p>
            {error && (
              <div style={{ background: 'rgba(255, 59, 48, 0.1)', color: '#ff3b30', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" autoComplete="new-password" />
              <PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm new password" autoComplete="new-password" />
              <button
                type="submit"
                disabled={loading}
                style={{ padding: '1rem', borderRadius: '8px', background: 'var(--accent)', color: '#000', fontWeight: '600', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}
              >
                {loading ? 'Saving...' : 'Save New Password'}
              </button>
            </form>
          </>
        )}

        {done && <p style={{ color: '#34c759', marginTop: '1.5rem' }}>Password updated. Opening the dashboard...</p>}

        {ready === false && <p style={{ color: 'var(--text-secondary)', marginTop: '1.5rem' }}>Checking your reset link...</p>}

        {ready === 'expired' && (
          <p style={{ color: 'var(--text-secondary)', marginTop: '1.5rem' }}>
            This reset link is invalid or has expired. <Link to="/admin" style={{ color: 'var(--accent)' }}>Go back to login</Link> and tap "Forgot password?" again.
          </p>
        )}
      </motion.div>
    </div>
  );
};

export default AdminResetPassword;
