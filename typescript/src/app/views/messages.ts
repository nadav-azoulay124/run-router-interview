import type { Action, ChatMessage } from '../types.ts';
import { escapeHtml } from './escapeHtml.ts';

const describeAction = (action: Action): string => `${action.runId}: ${action.instruction}`;

export const renderActions = (actions: Action[]): string =>
  actions.length === 0
    ? ''
    : `<div class="actions">${actions
        .map((action) => `<div class="action"><b>${action.tool}</b> → ${escapeHtml(describeAction(action))}</div>`)
        .join('')}</div>`;

export const renderMessage = (message: ChatMessage): string =>
  message.role === 'user'
    ? `<div class="user">${escapeHtml(message.content)}</div>`
    : `${renderActions(message.actions ?? [])}<div class="ai">${escapeHtml(message.content)}</div>`;

export const renderMessages = (messages: ChatMessage[]): string => messages.map(renderMessage).join('');
