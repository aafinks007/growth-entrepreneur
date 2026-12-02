import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { getSetting } from '../lib/siteSettings';

// Shows the page only when its on/off switch in the admin panel is ON; otherwise goes to the home page
const SettingGate = ({ settingKey, children }) => {
  const [allowed, setAllowed] = useState(null);
  useEffect(() => {
    getSetting(settingKey, true).then((v) => setAllowed(v !== false)).catch(() => setAllowed(true));
  }, [settingKey]);
  if (allowed === null) return null;
  return allowed ? children : <Navigate to="/" replace />;
};

export default SettingGate;
