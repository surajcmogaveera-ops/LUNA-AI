import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Google Maps Platform Case A (Demo Key) Quota & Auth Failure Listeners (registered before React mount)
window.addEventListener('error', () => {
  // Handled cleanly in ErrorBoundary / Maps listeners
});

(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const origErr = console.error.bind(console);
console.error = (...args: unknown[]) => {
  origErr(...args);
  if (args.some((a) => typeof a === 'string' && /OverQuotaMapError|QuotaExceededError|ApiTargetBlockedMapError/i.test(a))) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
