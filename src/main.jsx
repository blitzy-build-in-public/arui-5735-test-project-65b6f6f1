import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

const container = document.getElementById('root');

if (!container) {
  throw new Error('Unable to mount the application: no #root element in the document.');
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
