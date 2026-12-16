import { runService } from '../db.ts';
import { describeResult, type EvalOutcome } from '../scoring.ts';
import type { EvalCase, EvalResult } from '../types.ts';
import { escapeHtml } from './escapeHtml.ts';

export type CaseStatus = 'not-run' | 'passed' | 'failed' | 'error';

export const statusLabels: Record<CaseStatus, string> = {
  'not-run': 'Not run',
  passed: 'Passed',
  failed: 'Failed',
  error: 'Error',
};

export const getCaseStatus = (outcome?: EvalOutcome): CaseStatus => {
  if (!outcome) {
    return 'not-run';
  }
  if (outcome.error) {
    return 'error';
  }
  return outcome.isCorrect ? 'passed' : 'failed';
};

// Each run id carries its summary as a tooltip, so the result can be checked against the runs list.
export const renderResult = (result: EvalResult): string => {
  const runIds = result.delegate.map(
    (runId) => `<code title="${escapeHtml(runService.getRun(runId)?.summary ?? 'unknown run')}">${escapeHtml(runId)}</code>`,
  );
  return result.delegate.length > 0 ? `delegate to ${runIds.join(', ')}` : escapeHtml(describeResult(result));
};

const renderGot = (outcome?: EvalOutcome): string => {
  if (!outcome) {
    return '<span class="muted">Not run yet</span>';
  }
  if (outcome.error) {
    return `<div class="case-error">${escapeHtml(outcome.error)}</div>`;
  }
  return `<div>${renderResult(outcome.result)}</div><div class="case-reply">${escapeHtml(outcome.reply)}</div>`;
};

const DISABLED_WHILE_RUNNING = '#message, form button, #tests button';

export const renderEvalCase = (evalCase: EvalCase, outcome?: EvalOutcome): string => {
  const status = getCaseStatus(outcome);
  const caseId = encodeURIComponent(evalCase.id);
  const showInChat = outcome
    ? `<button class="secondary" hx-get="/eval/cases/${caseId}/trace" hx-target="#log" hx-swap="beforeend">Show in chat</button>`
    : '';
  return `
<div class="case ${status}" data-case-id="${escapeHtml(evalCase.id)}">
  <div class="case-id">
    <code>${escapeHtml(evalCase.id)}</code>
    <span class="badge result ${status}">${statusLabels[status]}</span>
    <span class="case-running">Running…</span>
  </div>
  <div class="case-message">${escapeHtml(evalCase.message)}</div>
  <div class="case-cell expected"><div class="case-label">Expected</div>${renderResult(evalCase.expected)}</div>
  <div class="case-cell got ${status}"><div class="case-label">Got</div>${renderGot(outcome)}</div>
  <div class="case-ms">${outcome ? `${outcome.elapsedMs} ms` : ''}</div>
  <div class="case-buttons">
    <button hx-post="/eval/cases/${caseId}/run?showInChat=true" hx-target="closest .case" hx-swap="outerHTML"
            hx-indicator="closest .case" hx-disabled-elt="${DISABLED_WHILE_RUNNING}">Run</button>
    ${showInChat}
  </div>
</div>`;
};

export const renderEvalCases = (evalCases: EvalCase[]): string => evalCases.map((evalCase) => renderEvalCase(evalCase)).join('');
