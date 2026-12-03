import { lazy, Suspense, useState, useEffect } from 'react';
import { LazyMotion, domAnimation, MotionConfig } from 'framer-motion';
import { BrowserRouter as Router, Routes, Route, Navigate, useParams } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import ScrollToTop from './components/ScrollToTop';
import SettingGate from './components/SettingGate';
import { getSetting } from './lib/siteSettings';
import { prefetchPortfolio } from './lib/portfolioData';

// Route-level code splitting: each page loads only when visited
const Skills = lazy(() => import('./pages/Services'));
const SkillDetail = lazy(() => import('./pages/ServiceDetail'));
const Projects = lazy(() => import('./pages/Projects'));
const ProjectCategory = lazy(() => import('./pages/ProjectCategory'));
const CaseStudy = lazy(() => import('./pages/CaseStudy'));
const Clients = lazy(() => import('./pages/Clients'));
const ClientDetail = lazy(() => import('./pages/ClientDetail'));
const Contact = lazy(() => import('./pages/Contact'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Businesses = lazy(() => import('./pages/Businesses'));
const BusinessDetail = lazy(() => import('./pages/BusinessDetail'));
const AdminLogin = lazy(() => import('./pages/Admin/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/Admin/AdminDashboard'));
const AdminResetPassword = lazy(() => import('./pages/Admin/AdminResetPassword'));

// Non-critical widgets load after the page is idle
const GlobalSearch = lazy(() => import('./components/GlobalSearch'));
const AIAssistant = lazy(() => import('./components/AIAssistant'));

const useWhenIdle = () => {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const run = () => setReady(true);
    const id = 'requestIdleCallback' in window ? window.requestIdleCallback(run, { timeout: 3000 }) : setTimeout(run, 2000);
    return () => ('cancelIdleCallback' in window ? window.cancelIdleCallback(id) : clearTimeout(id));
  }, []);
  return ready;
};

// AI assistant is shown unless switched off in Admin > AI Assistant
const useAIEnabled = (idle) => {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (!idle) return;
    getSetting('show_ai_assistant', false).then((v) => setEnabled(v === true)).catch(() => {});
  }, [idle]);
  return enabled;
};

// After the first page has loaded, quietly download the other main pages and the projects data,
// so tapping Skills, Projects or a category opens instantly instead of waiting
const usePrefetchPages = (idle) => {
  useEffect(() => {
    if (!idle) return;
    const conn = navigator.connection;
    if (conn && (conn.saveData || /2g/.test(conn.effectiveType || ''))) return;
    prefetchPortfolio();
    import('./pages/Services');
    import('./pages/Projects');
    import('./pages/ProjectCategory');
    import('./pages/ServiceDetail');
    import('./pages/CaseStudy');
    import('./pages/Contact');
  }, [idle]);
};

// Old /services links keep working
const OldServiceRedirect = () => <Navigate to={`/skills/${useParams().slug}`} replace />;

const PageLoader = () => (
  <div style={{ paddingTop: '140px', minHeight: '60vh', textAlign: 'center', color: 'var(--accent)' }}>Loading...</div>
);

// Password-reset emails may land on any page: forward them to the reset form
if (typeof window !== 'undefined' && /type=recovery/.test(window.location.hash) && window.location.pathname !== '/admin/reset-password') {
  window.location.replace('/admin/reset-password' + window.location.hash);
}

function App() {
  const idle = useWhenIdle();
  const aiEnabled = useAIEnabled(idle);
  usePrefetchPages(idle);
  return (
    <LazyMotion features={domAnimation}>
    <MotionConfig reducedMotion="user">
    <Router>
      <ScrollToTop />
      <div className="App">
        <Navbar />
        <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/skills" element={<Skills />} />
          <Route path="/skills/:slug" element={<SkillDetail />} />
          <Route path="/services" element={<Navigate to="/skills" replace />} />
          <Route path="/services/:slug" element={<OldServiceRedirect />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:slug" element={<ProjectCategory />} />
          <Route path="/strategy/:slug" element={<CaseStudy />} />
          <Route path="/clients" element={<SettingGate settingKey="show_clients"><Clients /></SettingGate>} />
          <Route path="/clients/:id" element={<SettingGate settingKey="show_clients"><ClientDetail /></SettingGate>} />
          <Route path="/businesses" element={<SettingGate settingKey="show_businesses"><Businesses /></SettingGate>} />
          <Route path="/businesses/:id" element={<SettingGate settingKey="show_businesses"><BusinessDetail /></SettingGate>} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/reset-password" element={<AdminResetPassword />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
        <Footer />
        {idle && (
          <Suspense fallback={null}>
            <GlobalSearch />
            {aiEnabled && <AIAssistant />}
          </Suspense>
        )}
        
        {/* Fixed WhatsApp Button */}
        <a 
          href="https://wa.me/97470294134" 
          target="_blank" 
          rel="noreferrer"
          className="whatsapp-float"
          aria-label="Chat on WhatsApp"
        >
          <svg width="35" height="35" viewBox="0 0 24 24" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133-.298-.347-.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
          </svg>
        </a>
      </div>
    </Router>
    </MotionConfig>
    </LazyMotion>
  );
}

export default App;
