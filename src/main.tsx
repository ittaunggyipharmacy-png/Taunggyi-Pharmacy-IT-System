import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AccessControlProvider } from './contexts/AccessControlContext';
import { installAssetsByUserDepartmentFilter } from './features/assets/assetsByUserDepartmentEnhancer';
import './index.css';

installAssetsByUserDepartmentFilter();

createRoot(document.getElementById('root')!).render(
 <StrictMode>
  <ErrorBoundary>
   <AccessControlProvider>
    <App />
   </AccessControlProvider>
  </ErrorBoundary>
 </StrictMode>,
);
