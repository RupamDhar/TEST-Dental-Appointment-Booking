import { useEffect, useState } from 'react';
import PatientPage from './components/PatientPage';
import AdminPage from './components/AdminPage';

function currentPath() {
  return window.location.pathname.replace(/\/+$/, '') || '/';
}

export default function App() {
  const [path, setPath] = useState(currentPath);

  useEffect(() => {
    const onPop = () => setPath(currentPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  if (path === '/admin') return <AdminPage />;
  return <PatientPage />;
}
