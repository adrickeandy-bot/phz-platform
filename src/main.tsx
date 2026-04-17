import { createRoot } from 'react-dom/client';
import App from '../App.tsx';   // ← changed from './App.tsx'
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
