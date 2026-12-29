import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { ShortStage } from './shorts/ShortStage';

const query = new URLSearchParams(window.location.search);
const short = query.get('short');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {short ? <ShortStage id={short} capture={query.get('capture') === '1'} /> : <App />}
  </StrictMode>
);
