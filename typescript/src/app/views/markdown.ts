import { Marked } from 'marked';

import { escapeHtml } from './escapeHtml.ts';

// Raw HTML inside the markdown is shown as text, not run.
const markdown = new Marked({ renderer: { html: ({ text }) => escapeHtml(text) } });

export const renderMarkdown = (text: string): string => markdown.parse(text, { async: false });
