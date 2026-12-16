// Runs the assistant over a messages file and prints what it did with each message.
//
// Usage (from the repo root):
//   npm run sample --prefix typescript                                   # TypeScript
//   npm run sample --prefix typescript -- --lang python                  # the Python assistant
// The flags are read by flags.ts.
import nodeFS from 'node:fs';

import { evalCaseService, runService } from './db.ts';
import { flags } from './flags.ts';
import { describeResult, evaluateCase, type EvalOutcome } from './scoring.ts';

const describeOutcome = ({ result, actions, reply, error }: EvalOutcome): string[] => {
  if (error) {
    return [`error: ${error}`];
  }
  const delegations = actions.map(
    (action) => `delegated to ${action.runId}: ${runService.getRun(action.runId)?.summary.slice(0, 70)}...`,
  );
  return result.delegate.length > 0 ? delegations : [`no tool call, replied: ${reply.slice(0, 120)}`];
};

const main = async (): Promise<void> => {
  const evalCases = evalCaseService.getEvalCases();
  console.log(`${flags.language} assistant, ${runService.getRunCount()} runs, ${evalCases.length} messages\n`);

  const outcomes: EvalOutcome[] = [];
  for (const evalCase of evalCases) {
    const outcome = await evaluateCase(evalCase);
    outcomes.push(outcome);
    console.log(`${outcome.isCorrect ? '✓' : '✗'} ${evalCase.id.padStart(4)}  ${String(outcome.elapsedMs).padStart(6)} ms  ${evalCase.message}`);
    describeOutcome(outcome).forEach((line) => console.log(`         ${line}`));
    if (!outcome.isCorrect) {
      console.log(`         expected: ${describeResult(evalCase.expected)}`);
    }
  }

  const correctCount = outcomes.filter((outcome) => outcome.isCorrect).length;
  console.log(`\n${correctCount}/${evalCases.length} correct`);
  if (flags.outPath) {
    const results = outcomes.map(({ evalCase, result, reply, elapsedMs, error }) => ({ id: evalCase.id, result, reply, ms: elapsedMs, error }));
    nodeFS.writeFileSync(flags.outPath, JSON.stringify(results, null, 2));
  }
};

await main();
process.exit(0);
