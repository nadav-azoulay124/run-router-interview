// One PM message through the assistant the candidate picked with --lang, and everything it did.
// The chat and the tests call runTurn, so both languages are scored and shown the same way.
import { flags, type Language } from './flags.ts';
import type { ModelCall } from './modelCalls.ts';
import { runPythonTurn } from './pythonAssistant.ts';
import type { Action, ChatMessage } from './types.ts';
import { runTypeScriptTurn } from './typescriptAssistant.ts';

export interface TurnResult {
    reply: string;
    actions: Action[];
    modelCalls: ModelCall[];
    error?: string;
}

export type TurnRunner = (message: string, history: ChatMessage[]) => Promise<TurnResult>;

const turnRunnersByLanguage: Record<Language, TurnRunner> = {
    typescript: runTypeScriptTurn,
    python: runPythonTurn,
};

export const runTurn = turnRunnersByLanguage[flags.language];
