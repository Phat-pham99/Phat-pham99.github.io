import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import App from './App';
import './index.css';

const root = document.getElementById('app');
if (!root) throw new Error('Missing #app root element');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
);
