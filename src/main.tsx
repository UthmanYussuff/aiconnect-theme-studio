// The studio's entry: the stand-in wallet goes in before any AI Connect client looks for it.
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import '@tensorpass/aiconnect-react/styles.css';
import './studio.css';
import { forgetConversations, installWallet } from './wallet.ts';
import { App } from './App.tsx';

installWallet();
forgetConversations();
createRoot(document.getElementById('root')!).render(
  <>
    <App />
    <Analytics />
  </>,
);
