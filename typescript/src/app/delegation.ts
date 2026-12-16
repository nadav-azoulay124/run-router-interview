// Hands an instruction to a run and records it. The tests score what is recorded here,
// so every delegate_to_run tool must call this function.
import { actionService, runService } from './db.ts';
import { ToolName } from './types.ts';

export const delegateToRun = (runId: string, instruction: string): string => {
    if (!runService.getRun(runId)) {
        return `Error: there is no run with id ${runId}.`;
    }
    actionService.recordAction({ tool: ToolName.DelegateToRun, runId, instruction });
    return `Delegated to ${runId}.`;
};
