import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../supabaseClient';
import { getSetting, setSetting } from '../../lib/siteSettings';
import ProjectsManager from '../../components/Admin/ProjectsManager';
import ClientsManager from '../../components/Admin/ClientsManager';
import BusinessesManager from '../../components/Admin/BusinessesManager';
import CategoriesManager from '../../components/Admin/CategoriesManager';
import ProfileManager from '../../components/Admin/ProfileManager';
import HomeImagesManager from '../../components/Admin/HomeImagesManager';
import AIAssistantManager from '../../components/Admin/AIAssistantManager';
import OverviewDashboard from '../../components/Admin/OverviewDashboard';

const AdminDashboard = () => {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [showBusinesses, setShowBusinesses] = useState(true);
  const [showClients, setShowClients] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/admin');
      } else {
        setSession(session);
      }
      
      setShowBusinesses((await getSetting('show_businesses', true)) !== false);
      setShowClients((await getSetting('show_clients', true)) !== false);

      setLoading(false);
    };

    checkSession();
  }, [navigate]);

  // Keep the sidebar eye icons in sync with the ON/OFF switches inside each section
  useEffect(() => {
    const sync = (e) => {
      if (e.detail?.key === 'show_clients') setShowClients(e.detail.value);
      if (e.detail?.key === 'show_businesses') setShowBusinesses(e.detail.value);
    };
    window.addEventListener('site-setting', sync);
    return () => window.removeEventListener('site-setting', sync);
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/admin');
  };

  const toggleBusinessFeatureVisibility = async (e) => {
    e.stopPropagation(); // prevent clicking the tab
    const newValue = !showBusinesses;
    setShowBusinesses(newValue);
    try { await setSetting('show_businesses', newValue); window.dispatchEvent(new CustomEvent('site-setting', { detail: { key: 'show_businesses', value: newValue } })); } catch (err) { setShowBusinesses(!newValue); alert('Could not save: ' + err.message); }
  };

  const toggleClientsVisibility = async (e) => {
    e.stopPropagation();
    const newValue = !showClients;
    setShowClients(newValue);
    try { await setSetting('show_clients', newValue); window.dispatchEvent(new CustomEvent('site-setting', { detail: { key: 'show_clients', value: newValue } })); } catch (err) { setShowClients(!newValue); alert('Could not save: ' + err.message); }
  };

  if (loading) return <div style={{ paddingTop: '140px', textAlign: 'center', color: 'var(--accent)' }}>Loading Secure Portal...</div>;
  if (!session) return null;

  return (
    <div className="admin-layout">
      {/* Sidebar */}
      <div className="admin-sidebar">
        <h3 style={{ color: 'var(--accent)', marginBottom: '2rem' }}>Admin Portal</h3>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1, marginBottom: '2rem' }}>
          <button 
            onClick={() => setActiveTab('overview')}
            style={{
              background: activeTab === 'overview' ? 'rgba(255,255,255,0.1)' : 'transparent',
              border: 'none',
              padding: '1rem',
              color: '#fff',
              textAlign: 'left',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'background 0.3s',
              fontWeight: 'bold'
            }}
          >
            Dashboard Overview
          </button>
          
          <div style={{ width: '100%', height: '1px', background: 'rgba(255,255,255,0.1)', margin: '0.5rem 0' }}></div>
          
          <button 
            onClick={() => setActiveTab('profile')}
            style={{
              background: activeTab === 'profile' ? 'rgba(255,255,255,0.1)' : 'transparent',
              border: 'none',
              padding: '1rem',
              color: '#fff',
              textAlign: 'left',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'background 0.3s'
            }}
          >
            Manage Profile (Home)
          </button>
          <button 
            onClick={() => setActiveTab('home_images')}
            style={{
              background: activeTab === 'home_images' ? 'rgba(255,255,255,0.1)' : 'transparent',
              border: 'none',
              padding: '1rem',
              color: '#fff',
              textAlign: 'left',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'background 0.3s'
            }}
          >
            Home Gallery Images
          </button>
          
          <div style={{ width: '100%', height: '1px', background: 'rgba(255,255,255,0.1)', margin: '0.5rem 0' }}></div>

          <button 
            onClick={() => setActiveTab('projects')}
            style={{
              background: activeTab === 'projects' ? 'rgba(255,255,255,0.1)' : 'transparent',
              border: 'none',
              padding: '1rem',
              color: '#fff',
              textAlign: 'left',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'background 0.3s'
            }}
          >
            Manage Projects
          </button>
          <button 
            onClick={() => setActiveTab('categories')}
            style={{
              background: activeTab === 'categories' ? 'rgba(255,255,255,0.1)' : 'transparent',
              border: 'none',
              padding: '1rem',
              color: '#fff',
              textAlign: 'left',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'background 0.3s'
            }}
          >
            Manage Categories
          </button>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <button 
              onClick={() => setActiveTab('clients')}
              style={{
                flex: 1,
                background: activeTab === 'clients' ? 'rgba(255,255,255,0.1)' : 'transparent',
                border: 'none',
                padding: '1rem',
                color: '#fff',
                textAlign: 'left',
                borderRadius: '8px',
                cursor: 'pointer',
                transition: 'background 0.3s'
              }}
            >
              Manage Clients
            </button>
            <button
              onClick={toggleClientsVisibility}
              title={showClients ? "Clients visible on website (click to hide)" : "Clients hidden from website (click to show)"}
              aria-label={showClients ? 'Hide clients from website' : 'Show clients on website'}
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: showClients ? '#34c759' : '#ff3b30', padding: '0.5rem' }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {showClients ? (
                  <>
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </>
                ) : (
                  <>
                    <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"></path>
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                  </>
                )}
              </svg>
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <button 
              onClick={() => setActiveTab('businesses')}
              style={{
                flex: 1,
                background: activeTab === 'businesses' ? 'rgba(255,255,255,0.1)' : 'transparent',
                border: 'none',
                padding: '1rem',
                color: '#fff',
                textAlign: 'left',
                borderRadius: '8px',
                cursor: 'pointer',
                transition: 'background 0.3s'
              }}
            >
              Manage Businesses
            </button>
            <button
              onClick={toggleBusinessFeatureVisibility}
              title={showBusinesses ? "Hide feature from public menu" : "Show feature in public menu"}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: showBusinesses ? '#34c759' : '#ff3b30',
                padding: '0.5rem'
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {showBusinesses ? (
                  <>
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </>
                ) : (
                  <>
                    <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"></path>
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                  </>
                )}
              </svg>
            </button>
          </div>
          
          <div style={{ width: '100%', height: '1px', background: 'rgba(255,255,255,0.1)', margin: '0.5rem 0' }}></div>
          
          <button 
            onClick={() => setActiveTab('ai_assistant')}
            style={{
              background: activeTab === 'ai_assistant' ? 'rgba(255,255,255,0.1)' : 'transparent',
              border: 'none',
              padding: '1rem',
              color: 'var(--accent)',
              textAlign: 'left',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'background 0.3s',
              fontWeight: '600'
            }}
          >
            AI Assistant
          </button>
        </div>

        <button 
          onClick={handleLogout}
          style={{
            background: 'transparent',
            border: '1px solid rgba(255, 59, 48, 0.5)',
            padding: '1rem',
            color: '#ff3b30',
            borderRadius: '8px',
            cursor: 'pointer',
            transition: 'background 0.3s',
            marginTop: 'auto'
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 59, 48, 0.1)'}
          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
        >
          Logout
        </button>
      </div>

      {/* Main Content */}
      <div className="admin-content">
        {activeTab === 'overview' && <OverviewDashboard setActiveTab={setActiveTab} />}
        {activeTab === 'profile' && <ProfileManager />}
        {activeTab === 'home_images' && <HomeImagesManager />}
        {activeTab === 'projects' && <ProjectsManager />}
        {activeTab === 'categories' && <CategoriesManager />}
        {activeTab === 'clients' && <ClientsManager />}
        {activeTab === 'businesses' && <BusinessesManager />}
        {activeTab === 'ai_assistant' && <AIAssistantManager />}
      </div>
    </div>
  );
};

export default AdminDashboard;
