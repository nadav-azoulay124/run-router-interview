// Runs one sample message through the assistant and compares what it did with what it should have done.
// The sample script and the Tests panel in the UI both score through this file.
import type { ModelCall } from './modelCalls.ts';
import { runTurn } from './turn.ts';
import type { Action, EvalCase, EvalResult } from './types.ts';

export interface EvalOutcome {
  evalCase: EvalCase;
  result: EvalResult;
  reply: string;
  actions: Action[];
  modelCalls: ModelCall[];
  isCorrect: boolean;
  elapsedMs: number;
  error?: string;
}

// ponytail: ask_pm was removed, so "asked the PM" means no delegation and a reply with a question mark.
// Swap for an LLM judge if this heuristic misjudges real replies.
const summarizeTurn = (actions: Action[], reply: string): EvalResult => {
  const delegate = [...new Set(actions.map((action) => action.runId))].sort();
  return { delegate, ask_pm: delegate.length === 0 && reply.includes('?') };
};

const isSameResult = (result: EvalResult, expected: EvalResult): boolean =>
  result.ask_pm === expected.ask_pm && JSON.stringify(result.delegate) === JSON.stringify(expected.delegate);

export const describeResult = (result: EvalResult): string => {
  if (result.delegate.length > 0) {
    return `delegate to ${result.delegate.join(', ')}`;
  }
  return result.ask_pm ? 'ask the PM' : 'no tool call';
};

// Each case runs on its own, with no chat history. Cases must run one at a time.
export const evaluateCase = async (evalCase: EvalCase): Promise<EvalOutcome> => {
  const started = performance.now();
  const { reply, actions, modelCalls, error } = await runTurn(evalCase.message, []);
  const elapsedMs = Math.round(performance.now() - started);
  const result = summarizeTurn(actions, reply);
  const isCorrect = error === undefined && isSameResult(result, evalCase.expected);
  return { evalCase, result, reply, actions, modelCalls, isCorrect, elapsedMs, error };
};
