// Records what the model is sent and what it answers, so a test run can show what the agent saw.
// It wraps the global fetch, so it catches every OpenAI call (Responses or Chat Completions),
// however the code around the model changes.

export interface ModelCall {
  request: unknown;
  response: unknown;
}

export type StepKind = 'system' | 'user' | 'assistant' | 'tool-call' | 'tool-result' | 'error';

export interface Step {
  kind: StepKind;
  text: string;
}

export interface ToolParameterView {
  name: string;
  type: string;
  description: string;
  isRequired: boolean;
}

export interface ToolView {
  name: string;
  description: string;
  parameters: ToolParameterView[];
}

export interface ModelCallView {
  systemPrompt: string;
  tools: ToolView[];
  input: Step[];
  output: Step[];
}

class ModelCallService {
  private readonly calls: ModelCall[] = [];

  recordCall(call: ModelCall): void {
    this.calls.push(call);
  }

  getCalls(): ModelCall[] {
    return [...this.calls];
  }
}

export const modelCallService = new ModelCallService();

const MODEL_PATH = /\/(responses|chat\/completions)$/;

const getUrl = (input: Parameters<typeof fetch>[0]): string => {
  if (input instanceof Request) {
    return input.url;
  }
  return input instanceof URL ? input.href : input;
};

const originalFetch = globalThis.fetch;

globalThis.fetch = async (input, init) => {
  const response = await originalFetch(input, init);
  const isModelCall = MODEL_PATH.test(new URL(getUrl(input)).pathname) && typeof init?.body === 'string';
  if (isModelCall) {
    const responseBody: unknown = await response.clone().json().catch(() => undefined);
    modelCallService.recordCall({ request: JSON.parse(String(init?.body)), response: responseBody });
  }
  return response;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const asText = (value: unknown): string => {
  if (typeof value === 'string') {
    return value;
  }
  return asArray(value)
    .map((part) => (isRecord(part) && typeof part.text === 'string' ? part.text : ''))
    .join('');
};

const roleKinds: Record<string, StepKind> = {
  system: 'system',
  developer: 'system',
  user: 'user',
  assistant: 'assistant',
  tool: 'tool-result',
};

const describeToolCall = (name: unknown, args: unknown): Step => ({ kind: 'tool-call', text: `${asText(name)}(${asText(args)})` });

// One request or response item, in either the Responses or the Chat Completions shape.
const toSteps = (item: unknown): Step[] => {
  if (!isRecord(item)) {
    return [];
  }
  if (item.type === 'function_call') {
    return [describeToolCall(item.name, item.arguments)];
  }
  if (item.type === 'function_call_output') {
    return [{ kind: 'tool-result', text: asText(item.output) }];
  }
  const kind = typeof item.role === 'string' ? roleKinds[item.role] : undefined;
  const text = asText(item.content);
  const message: Step[] = kind && text ? [{ kind, text }] : [];
  const toolCalls = asArray(item.tool_calls).map((call) => {
    const fn = isRecord(call) && isRecord(call.function) ? call.function : {};
    return describeToolCall(fn.name, fn.arguments);
  });
  return [...message, ...toolCalls];
};

// Keeps each parameter's name, type, description and whether it is required; drops the rest of the JSON schema.
const toToolParameters = (schema: unknown): ToolParameterView[] => {
  const properties = isRecord(schema) && isRecord(schema.properties) ? schema.properties : {};
  const required = isRecord(schema) ? asArray(schema.required) : [];
  return Object.entries(properties).map(([name, property]) => ({
    name,
    type: isRecord(property) ? asText(property.type) : '',
    description: isRecord(property) ? asText(property.description) : '',
    isRequired: required.includes(name),
  }));
};

const toTool = (tool: unknown): ToolView => {
  const definition = isRecord(tool) && isRecord(tool.function) ? tool.function : isRecord(tool) ? tool : {};
  return {
    name: asText(definition.name),
    description: asText(definition.description),
    parameters: toToolParameters(definition.parameters),
  };
};

const getOutputSteps = (response: unknown): Step[] => {
  if (!isRecord(response)) {
    return [{ kind: 'error', text: 'No readable response (streamed or failed).' }];
  }
  if (isRecord(response.error)) {
    return [{ kind: 'error', text: asText(response.error.message) }];
  }
  const firstChoice = asArray(response.choices)[0];
  const chatMessage = isRecord(firstChoice) ? firstChoice.message : undefined;
  return chatMessage ? toSteps(chatMessage) : asArray(response.output).flatMap(toSteps);
};

const normalize = (step: Step): string => `${step.kind}:${step.text.replace(/\s+/g, '')}`;

// A later model call in a tool loop is sent the whole conversation again. When it starts with everything
// the previous call saw and answered, only the rest is new.
export const getNewInput = (previous: ModelCallView | undefined, current: ModelCallView): Step[] => {
  if (!previous) {
    return current.input;
  }
  const alreadyShown = [...previous.input, ...previous.output].map(normalize);
  const startsWithShown = alreadyShown.every((step, index) => normalize(current.input[index] ?? { kind: 'error', text: '' }) === step);
  return startsWithShown ? current.input.slice(alreadyShown.length) : current.input;
};

export const isSameSetup = (previous: ModelCallView | undefined, current: ModelCallView): boolean =>
  previous !== undefined &&
  previous.systemPrompt === current.systemPrompt &&
  JSON.stringify(previous.tools) === JSON.stringify(current.tools);

export const describeModelCall = ({ request, response }: ModelCall): ModelCallView => {
  const body = isRecord(request) ? request : {};
  const items = typeof body.input === 'string' ? [{ role: 'user', content: body.input }] : asArray(body.input ?? body.messages);
  const steps = items.flatMap(toSteps);
  const systemParts = [asText(body.instructions), ...steps.filter((step) => step.kind === 'system').map((step) => step.text)];
  return {
    systemPrompt: systemParts.filter(Boolean).join('\n\n'),
    tools: asArray(body.tools).map(toTool),
    input: steps.filter((step) => step.kind !== 'system'),
    output: getOutputSteps(response),
  };
};
