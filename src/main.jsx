import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

// El Panel del Estudio (Firebase) vive en /panel y se carga aparte,
// para que el resto de la web no descargue Firebase.
const PanelEstudio = lazy(() => import('./PanelEstudio.jsx'));

const ruta = window.location.pathname.replace(/\/+$/, '');
const esPanel = ruta === '/panel';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {esPanel ? (
      <Suspense fallback={<div style={{ minHeight: '100vh', background: '#EDEAE3' }} />}>
        <PanelEstudio />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>
);
