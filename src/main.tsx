import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import { acceptPreviewLink } from './services/reading';
import Bible365EntryShell from './components/Bible365EntryShell';
import {runBible365QueensTemplateReadback} from './queensTemplateRuntime';
import './index.css';

acceptPreviewLink();
const root = document.getElementById('root')!;
const qtaReadback = new URLSearchParams(window.location.search).get('qta_runtime') === '1';

if (qtaReadback) {
  root.textContent = JSON.stringify(runBible365QueensTemplateReadback());
} else {
  createRoot(root).render(
    <StrictMode>
      <Bible365EntryShell />
    </StrictMode>,
  );
}