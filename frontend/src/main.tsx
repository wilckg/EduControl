import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './style.css';
import './styles/v1_1.css';

createRoot(document.getElementById('root')!).render(<ErrorBoundary><App/></ErrorBoundary>);

import './styles/v1_1_stage2.css';

import './styles/v1_1_stage4.css';
import './styles/v1_1_stage5.css';
