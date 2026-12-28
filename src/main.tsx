import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined') {
  try {
    registerSW({
      immediate: true,
      onRegisterError() {
        // Ignore SW errors on restricted or subpath hosts
      },
    });
  } catch {
    // Ignore SW errors so the app always mounts cleanly
  }
}

createRoot(document.getElementById('root')!).render(<App />);
