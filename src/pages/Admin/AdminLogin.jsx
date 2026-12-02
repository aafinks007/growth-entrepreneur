import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { m as motion } from 'framer-motion';
import { supabase } from '../../supabaseClient';
import PasswordInput from '../../components/PasswordInput';

const AdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      navigate('/admin/dashboard');
    }
  };

  // Sends a password reset link to the admin email
  const handleForgot = async () => {
    setError(null);
    setNotice(null);
    if (!email) {
      setError('Enter your admin email first, then tap "Forgot password?"');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/admin/reset-password`,
    });
    setLoading(false);
    if (error) setError(error.message);
    else setNotice(`Password reset link sent to ${email}. Check your inbox (and spam folder).`);
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      padding: '2rem'
    }}>
      <motion.div 
        className="glass-panel"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ 
          maxWidth: '400px', 
          width: '100%', 
          padding: '3rem 2rem',
          textAlign: 'center'
        }}
      >
        <div style={{ marginBottom: '2rem' }}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '1rem' }}>
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0110 0v4"></path>
          </svg>
          <h2 style={{ color: '#fff' }}>Admin Portal</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Secure login required</p>
        </div>

        {error && (
          <div style={{ 
            background: 'rgba(255, 59, 48, 0.1)', 
            color: '#ff3b30', 
            padding: '1rem', 
            borderRadius: '8px',
            marginBottom: '1.5rem',
            fontSize: '0.9rem'
          }}>
            {error}
          </div>
        )}

        {notice && (
          <div style={{ background: 'rgba(52, 199, 89, 0.1)', color: '#34c759', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
            {notice}
          </div>
        )}

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <input 
              type="email" 
              autoComplete="email"
              placeholder="Admin Email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '1rem',
                borderRadius: '8px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#fff',
                outline: 'none'
              }}
            />
          </div>
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} />
          <button 
            type="submit" 
            disabled={loading}
            style={{
              padding: '1rem',
              borderRadius: '8px',
              background: 'var(--accent)',
              color: '#000',
              fontWeight: '600',
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              transition: 'opacity 0.3s'
            }}
          >
            {loading ? 'Please wait...' : 'Secure Login'}
          </button>
          <button
            type="button"
            onClick={handleForgot}
            disabled={loading}
            style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', fontSize: '0.95rem', padding: '0.5rem' }}
          >
            Forgot password?
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default AdminLogin;
