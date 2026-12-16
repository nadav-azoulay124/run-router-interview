// Command-line flags shared by the chat server and the sample script. Paths are relative to the repo root.
//   --runs <file>        the runs file (default data/runs.small.json)
//   --messages <file>    the test messages (default data/messages.json)
//   --lang <language>    which assistant answers: typescript (default) or python
import nodePath from 'node:path';
import { parseArgs } from 'node:util';

export const languages = ['typescript', 'python'] as const;
export type Language = (typeof languages)[number];

const isLanguage = (value: string): value is Language => languages.some((language) => language === value);

const { values } = parseArgs({
    options: {
        runs: { type: 'string', default: 'data/runs.small.json' },
        messages: { type: 'string', default: 'data/messages.json' },
        lang: { type: 'string', default: 'typescript' },
        out: { type: 'string' },
    },
    strict: false,
});

const language = String(values.lang);
if (!isLanguage(language)) {
    throw new Error(`--lang must be one of: ${languages.join(', ')}. Got "${language}".`);
}

export const repoRoot = nodePath.resolve(import.meta.dirname, '..', '..', '..');

export const flags = {
    runsPath: nodePath.resolve(repoRoot, String(values.runs)),
    messagesPath: nodePath.resolve(repoRoot, String(values.messages)),
    language,
    outPath: typeof values.out === 'string' ? values.out : undefined,
};
