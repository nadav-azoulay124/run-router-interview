// Runs a turn through the TypeScript assistant in src/assistant.
// Turns must run one at a time: they share one action list and one model call list.
import { handleMessage } from '../assistant/agent.ts';
import { actionService } from './db.ts';
import { describeError } from './errors.ts';
import { modelCallService } from './modelCalls.ts';
import type { TurnRunner } from './turn.ts';

export const runTypeScriptTurn: TurnRunner = async (message, history) => {
    const actionCountBefore = actionService.getActions().length;
    const modelCallCountBefore = modelCallService.getCalls().length;
    let reply = '';
    let error: string | undefined;
    try {
        reply = await handleMessage(message, history);
    } catch (caught: unknown) {
        error = describeError(caught);
    }
    return {
        reply,
        actions: actionService.getActions().slice(actionCountBefore),
        modelCalls: modelCallService.getCalls().slice(modelCallCountBefore),
        error,
    };
};
