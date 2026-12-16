// A test run as it appears in the chat: the system prompt and tools the model was sent, the messages,
// tool calls and answers in order, and the expected result next to what happened.
import {
  describeModelCall,
  getNewInput,
  isSameSetup,
  type ModelCallView,
  type Step,
  type StepKind,
  type ToolView,
} from '../modelCalls.ts';
import type { EvalOutcome } from '../scoring.ts';
import { escapeHtml } from './escapeHtml.ts';
import { getCaseStatus, renderResult, statusLabels } from './eval.ts';
import { renderMarkdown } from './markdown.ts';

const stepRenderers: Record<StepKind, (text: string) => string> = {
  system: (text) => `<div class="markdown">${text}</div>`,
  user: (text) => `<div class="user">${text}</div>`,
  assistant: (text) => `<div class="ai">${text}</div>`,
  'tool-call': (text) => `<div class="action"><b>tool call</b> ${text}</div>`,
  'tool-result': (text) => `<div class="tool-result"><b>tool result</b> ${text}</div>`,
  error: (text) => `<div class="case-error">${text}</div>`,
};

const renderSteps = (steps: Step[]): string => steps.map((step) => stepRenderers[step.kind](escapeHtml(step.text))).join('');

const renderTool = (tool: ToolView): string => {
  const parameters = tool.parameters
    .map((parameter) => {
      const optional = parameter.isRequired ? '' : ', optional';
      return `<li><code>${escapeHtml(parameter.name)}</code> <span class="muted">(${escapeHtml(parameter.type)}${optional})</span> ${escapeHtml(parameter.description)}</li>`;
    })
    .join('');
  return `<div class="tool"><code><b>${escapeHtml(tool.name)}</b></code> ${escapeHtml(tool.description)}<ul>${parameters}</ul></div>`;
};

const renderSetup = (view: ModelCallView): string => {
  const toolNames = view.tools.map((tool) => tool.name).join(', ') || 'none';
  return `
  <details><summary>System prompt · ${view.systemPrompt.length} characters</summary><div class="trace-box markdown">${renderMarkdown(view.systemPrompt)}</div></details>
  <details><summary>Tools · ${escapeHtml(toolNames)}</summary><div class="trace-box">${view.tools.map(renderTool).join('')}</div></details>`;
};

// One timeline for the whole turn: the prompt and tools (again only if they change), then each new message and answer.
const renderModelCall = (view: ModelCallView, index: number, views: ModelCallView[]): string => {
  const previous = views[index - 1];
  const setup = isSameSetup(previous, view) ? '' : renderSetup(view);
  return `${setup}${renderSteps([...getNewInput(previous, view), ...view.output])}`;
};

export const renderTrace = (outcome: EvalOutcome): string => {
  const status = getCaseStatus(outcome);
  const modelCalls = outcome.modelCalls.map(describeModelCall).map(renderModelCall).join('');
  const error = outcome.error ? `<div class="case-error">${escapeHtml(outcome.error)}</div>` : '';
  const got = outcome.error ? 'an error' : renderResult(outcome.result);
  return `
<div class="trace ${status}">
  <div class="trace-head">
    <b>Test ${escapeHtml(outcome.evalCase.id)}</b>
    <span class="badge result ${status}">${statusLabels[status]}</span>
    <span class="case-ms">${outcome.elapsedMs} ms</span>
  </div>
  ${modelCalls}
  ${error}
  <div class="trace-result">
    <div class="case-cell expected"><div class="case-label">Expected</div>${renderResult(outcome.evalCase.expected)}</div>
    <div class="case-cell got ${status}"><div class="case-label">Got</div>${got}</div>
  </div>
</div>`;
};
