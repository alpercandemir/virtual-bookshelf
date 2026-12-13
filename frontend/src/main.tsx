import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// The second edition lives at /v2 and is loaded on its own, so the classic
// edition at "/" is unchanged.
const isV2 = /^\/v2(\/|$)/.test(window.location.pathname);
const V2App = lazy(() => import('./v2/V2App'));

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {isV2 ? (
      <Suspense fallback={null}>
        <V2App />
      </Suspense>
    ) : (
      <App />
    )}
  </React.StrictMode>
);
