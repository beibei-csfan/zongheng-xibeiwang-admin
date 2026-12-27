import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/noto-sans-sc/index.css';
import '@fontsource-variable/space-grotesk/index.css';
import '@fontsource-variable/jetbrains-mono/index.css';
import 'antd/dist/reset.css';
import './styles/global.css';
import { AdminProvider } from './store/AdminStore';
import { App } from './App';

const container = document.getElementById('root');
if (!container) {
  throw new Error('未找到挂载节点 #root');
}

ReactDOM.createRoot(container).render(
  <React.StrictMode>
    <AdminProvider>
      <App />
    </AdminProvider>
  </React.StrictMode>,
);
