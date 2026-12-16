# PM assistant

An AI assistant for property managers, a chat page to talk to it, and tests.
The assistant is in Python and in TypeScript; work in one of them.

## Layout

| Path | What it is |
|---|---|
| `python/assistant/` | The Python assistant: `agent.py` (prompt and `handle_message(message, history)`) and `tools.py` (`delegate_to_run`) |
| `typescript/src/assistant/` | The TypeScript assistant: `agent.ts` (prompt and `handleMessage(message, history)`) and `tools.ts` (`delegate_to_run`) |
| `python/app/`, `typescript/src/app/` | The chat page, the tests and the scoring |
| `data/runs.small.json` | The runs |
| `data/messages.json` | The test messages, each with its expected result |

Change only the `assistant/` folder of your language; add files there as
needed. Everything in `app/` stays as it is, and so do these, because the
chat page and the tests depend on them:

- the entry point `handle_message(message, history)` / `handleMessage(message, history)`
- the tool `delegate_to_run(run_id, instruction)`, with its name and arguments,
  calling `delegate_to_run` from `app.delegation` / `delegateToRun` from `app/delegation.ts`

The runs come from the run service:

- Python: `from app.db import run_service`, then `run_service.get_runs()` and `run_service.get_run(run_id)`
- TypeScript: `runService` from `typescript/src/app/db.ts`, with `runService.getRuns()` and `runService.getRun(id)`

## Setup

Put the OpenAI key in `typescript/.env`:

    cp typescript/.env.example typescript/.env    # then fill in OPENAI_API_KEY

In a Codespace the dependencies are already installed. Locally:

    npm install --prefix typescript
    pip install -r python/requirements.txt         # only for Python, needs Python 3.10+

## Run the chat page and tests

One page for both languages; `--lang` picks which assistant answers
(TypeScript when left out):

    npm run serve --prefix typescript                       # TypeScript
    npm run serve --prefix typescript -- --lang python      # Python

Open port 3000. Restart the server after changing the assistant.

- **Chat**: talk to the assistant; its tool calls show under each reply.
- **Tests**, at the bottom: **Run all** runs every test message, **Run** runs one.
  Each shows what the assistant did next to what it should have done.
- **Show in chat** shows a test's run: the system prompt and tools the model
  was sent, the message, the tool calls and the answer.

## Run the tests in the terminal

    npm run sample --prefix typescript -- --lang python

Leave out `--lang python` for TypeScript. Python runs with `python3`; set
`PYTHON` to use another interpreter.
