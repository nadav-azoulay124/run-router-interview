// The assistant's tools. You can change this file, and add tools.
// Keep delegate_to_run with its name and arguments, and keep it calling delegateToRun: the tests score those calls.
import { tool } from 'langchain';
import { z } from 'zod';

import { delegateToRun } from '../app/delegation.ts';
import { ToolName } from '../app/types.ts';

export const delegateToRunTool = tool(({ run_id, instruction }) => delegateToRun(run_id, instruction), {
    name: ToolName.DelegateToRun,
    description: 'Hand an instruction to one run. The agent that owns the run carries it out.',
    schema: z.object({
        run_id: z.string().describe('The id of the run, for example run_4be1c9.'),
        instruction: z.string().describe('What the run should do, in plain words.'),
    }),
});
