import nodeFS from 'node:fs';

import { flags } from './flags.ts';
import type { Action, ChatMessage, EvalCase, Run } from './types.ts';

// ponytail: runs have no status field, so "open" is read from the summary text
export const isRunOpen = (run: Run): boolean => run.summary.includes('still open');

export class RunService {
    private readonly runsById: Map<string, Run>;

    constructor(runsPath: string) {
        const runs = JSON.parse(nodeFS.readFileSync(runsPath, 'utf8')) as Run[];
        this.runsById = new Map(runs.map((run) => [run.id, run]));
    }

    getRun(runId: string): Run | undefined {
        return this.runsById.get(runId);
    }

    getRunCount(): number {
        return this.runsById.size;
    }

    getRuns(): Run[] {
        return [...this.runsById.values()];
    }

    getActiveRuns(): Run[] {
        return this.getRuns().filter(isRunOpen);
    }
}

export class MessageService {
    private messages: ChatMessage[] = [];

    storeMessage(message: ChatMessage): void {
        this.messages.push(message);
    }

    getMessages(): ChatMessage[] {
        return [...this.messages];
    }

    reset(): void {
        this.messages = [];
    }
}

// ponytail: one shared list, so turns must run one at a time or their tool calls mix
export class ActionService {
    private readonly actions: Action[] = [];

    recordAction(action: Action): void {
        this.actions.push(action);
    }

    getActions(): Action[] {
        return [...this.actions];
    }
}

export class EvalCaseService {
    private readonly evalCases: EvalCase[];

    constructor(messagesPath: string) {
        this.evalCases = JSON.parse(nodeFS.readFileSync(messagesPath, 'utf8')) as EvalCase[];
    }

    getEvalCases(): EvalCase[] {
        return [...this.evalCases];
    }

    getEvalCase(evalCaseId: string): EvalCase | undefined {
        return this.evalCases.find((evalCase) => evalCase.id === evalCaseId);
    }
}

export const runService = new RunService(flags.runsPath);
export const evalCaseService = new EvalCaseService(flags.messagesPath);
export const messageService = new MessageService();
export const actionService = new ActionService();
