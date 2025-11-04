import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

// Note: StrictMode is disabled because react-beautiful-dnd is not compatible with React 18 StrictMode
// which causes "Cannot find droppable entry" errors
ReactDOM.createRoot(document.getElementById('root')!).render(
  <App />
);
