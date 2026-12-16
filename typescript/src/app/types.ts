export interface Run {
    id: string;
    agent: 'maintenance' | 'lease_renewal';
    summary: string;
}

export interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
    actions?: Action[];
}

export enum ToolName {
  DelegateToRun = 'delegate_to_run',
}

export interface Action {
  tool: ToolName;
  runId: string;
  instruction: string;
}

export interface EvalResult {
  delegate: string[];
  ask_pm: boolean;
}

export interface EvalCase {
  id: string;
  message: string;
  expected: EvalResult;
}
