import nodePath from 'node:path';

import express from 'express';

import { evalCaseService, messageService, runService } from './db.ts';
import { flags } from './flags.ts';
import { evaluateCase, type EvalOutcome } from './scoring.ts';
import { runTurn } from './turn.ts';
import type { ChatMessage } from './types.ts';
import { renderEvalCase, renderEvalCases } from './views/eval.ts';
import { renderMessage, renderMessages } from './views/messages.ts';
import { renderRuns } from './views/runs.ts';
import { renderTrace } from './views/trace.ts';

const PORT = Number(process.env.PORT ?? 3000);
const packageRoot = nodePath.resolve(import.meta.dirname, '..', '..');

const app = express();
app.use(express.urlencoded({ extended: false }));

// serve static files
app.use(express.static(nodePath.resolve(packageRoot, 'public')));
app.use('/vendor', express.static(nodePath.resolve(packageRoot, 'node_modules', 'htmx.org', 'dist')));

// serve runs UI
app.get('/runs', (_request, response) => {
    response.send(renderRuns(runService.getRuns()));
});

app.get('/language', (_request, response) => {
    response.send(flags.language === 'python' ? 'Python' : 'TypeScript');
});

// serve messages UI
app.get('/messages', (_request, response) => {
    response.send(renderMessages(messageService.getMessages()));
});

// reset agent context route
app.post('/reset', (_request, response) => {
    messageService.reset();
    response.send('');
});

// chat with agent route
app.post('/chat', async (request, response) => {
    const { message } = request.body as { message: string };
    console.log(`received message: ${message}`);

    try {
        const { reply, actions, error } = await runTurn(message, messageService.getMessages());
        if (error) {
            throw new Error(error);
        }
        const userMessage: ChatMessage = { role: 'user', content: message };
        const assistantMessage: ChatMessage = { role: 'assistant', content: reply, actions };

        messageService.storeMessage(userMessage);
        messageService.storeMessage(assistantMessage);

        response.send(renderMessage(assistantMessage));
    } catch (error: unknown) {
        console.error(error);
        response.send(renderMessage({ role: 'assistant', content: 'Server error.' }));
    }
});

// tests: the sample messages with their expected results
app.get('/eval/cases', (_request, response) => {
    response.send(renderEvalCases(evalCaseService.getEvalCases()));
});

const lastOutcomesByCaseId = new Map<string, EvalOutcome>();

// run one test and return its row; with ?showInChat=true its run is also added to the chat
app.post('/eval/cases/:id/run', async (request, response) => {
    const evalCase = evalCaseService.getEvalCase(request.params.id);
    if (!evalCase) {
        response.status(404).send('');
        return;
    }
    const outcome = await evaluateCase(evalCase);
    lastOutcomesByCaseId.set(evalCase.id, outcome);
    console.log(`test ${evalCase.id}: ${outcome.isCorrect ? 'passed' : 'failed'}`);
    const chatTrace = request.query.showInChat === 'true' ? `<div hx-swap-oob="beforeend:#log">${renderTrace(outcome)}</div>` : '';
    response.send(`${renderEvalCase(evalCase, outcome)}${chatTrace}`);
});

// show a test's last run in the chat: what the model was sent, what it answered, expected vs got
app.get('/eval/cases/:id/trace', (request, response) => {
    const outcome = lastOutcomesByCaseId.get(request.params.id);
    if (!outcome) {
        response.status(404).send('');
        return;
    }
    response.send(renderTrace(outcome));
});

app.listen(PORT, () => {
    console.log(`http://localhost:${PORT} (${flags.language} assistant, ${runService.getActiveRuns().length} active runs)`);
});
