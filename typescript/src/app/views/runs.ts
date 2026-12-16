import { isRunOpen } from '../db.ts';
import type { Run } from '../types.ts';
import { escapeHtml } from './escapeHtml.ts';

const agentLabels: Record<Run['agent'], string> = { maintenance: 'Maintenance', lease_renewal: 'Lease renewal' };

// The summary's first sentence names the tenant and the place, so it works as a title.
const splitSummary = (summary: string): { title: string; details: string } => {
  const firstSentenceEnd = summary.indexOf('. ');
  return firstSentenceEnd === -1
    ? { title: summary, details: '' }
    : { title: summary.slice(0, firstSentenceEnd + 1), details: summary.slice(firstSentenceEnd + 2) };
};

const renderRun = (run: Run): string => {
  const isOpen = isRunOpen(run);
  const { title, details } = splitSummary(run.summary);
  return `
<div class="run ${run.agent} ${isOpen ? 'open' : 'finished'}">
  <div class="run-head">
    <span class="badge type ${run.agent}">${agentLabels[run.agent]}</span>
    <span class="badge status ${isOpen ? 'open' : 'finished'}">${isOpen ? 'Open' : 'Finished'}</span>
    <code>${escapeHtml(run.id)}</code>
  </div>
  <div class="run-title">${escapeHtml(title)}</div>
  <div class="run-details">${escapeHtml(details)}</div>
</div>`;
};

// Open runs first, then finished ones.
export const renderRuns = (runs: Run[]): string => {
  const openRuns = runs.filter(isRunOpen);
  const finishedRuns = runs.filter((run) => !isRunOpen(run));
  return `<div class="runs-count">${openRuns.length} open · ${finishedRuns.length} finished</div>${[...openRuns, ...finishedRuns].map(renderRun).join('')}`;
};
