// Runs a turn through the Python assistant in python/assistant. On the first turn it starts
// python/app/server.py, which prints `READY <port>`, and stops it when this process exits.
// PYTHON picks the interpreter (default python3); it needs Python 3.10+ with python/requirements.txt.
import { spawn } from 'node:child_process';
import { Socket } from 'node:net';
import nodePath from 'node:path';
import { createInterface } from 'node:readline';

import { z } from 'zod';

import { describeError } from './errors.ts';
import { flags, repoRoot } from './flags.ts';
import type { TurnRunner } from './turn.ts';
import { ToolName } from './types.ts';

const PYTHON = process.env.PYTHON ?? 'python3';
const READY_LINE = /^READY (\d+)$/;

const TurnResultSchema = z.object({
    reply: z.string(),
    actions: z.array(z.object({ tool: z.enum(ToolName), runId: z.string(), instruction: z.string() })),
    modelCalls: z.array(z.object({ request: z.unknown(), response: z.unknown() })),
    error: z.string().nullable(),
});

const stopOnExit = (stop: () => void): void => {
    process.on('exit', stop);
    for (const signal of ['SIGINT', 'SIGTERM'] as const) {
        process.once(signal, () => {
            stop();
            process.exit(130);
        });
    }
};

// Resolves with the bridge's URL once it is ready. The bridge does not keep this process alive.
const startBridge = (): Promise<string> =>
    new Promise((resolve, reject) => {
        const bridge = spawn(PYTHON, ['-m', 'app.server', '--runs', flags.runsPath, '--port', '0'], {
            cwd: nodePath.resolve(repoRoot, 'python'),
            stdio: ['ignore', 'pipe', 'inherit'],
        });
        stopOnExit(() => bridge.kill());
        bridge.on('error', (error) => reject(new Error(`Could not start ${PYTHON} (${error.message}). Set PYTHON to a Python 3.10+.`)));
        bridge.on('exit', (code) => reject(new Error(`The Python assistant stopped (exit code ${code}). Its error is in the terminal.`)));
        createInterface({ input: bridge.stdout }).on('line', (line) => {
            const port = READY_LINE.exec(line)?.[1];
            if (!port) {
                console.log(`[python] ${line}`);
                return;
            }
            bridge.unref();
            if (bridge.stdout instanceof Socket) {
                bridge.stdout.unref();
            }
            resolve(`http://127.0.0.1:${port}`);
        });
    });

let bridgeUrl: Promise<string> | undefined;

export const runPythonTurn: TurnRunner = async (message, history) => {
    try {
        bridgeUrl ??= startBridge();
        const response = await fetch(`${await bridgeUrl}/turn`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message, history: history.map(({ role, content }) => ({ role, content })) }),
        });
        const { reply, actions, modelCalls, error } = TurnResultSchema.parse(await response.json());
        return {
            reply,
            actions,
            modelCalls: modelCalls.map(({ request, response: modelResponse }) => ({ request, response: modelResponse })),
            error: error ?? undefined,
        };
    } catch (caught: unknown) {
        return { reply: '', actions: [], modelCalls: [], error: describeError(caught) };
    }
};
