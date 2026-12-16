// The assistant. You can change this file, and add files next to it in src/assistant.
// Keep handleMessage(message, history) as the entry point: the chat and the tests call it.
// The runs are in runService (src/app/db.ts): runService.getRuns(), runService.getRun(id).
import { ChatOpenAI } from '@langchain/openai';
import { AIMessage, type BaseMessage, createAgent, HumanMessage } from 'langchain';

import { ToolName } from '../app/types.ts';
import type { ChatMessage } from '../app/types.ts';
import { delegateToRunTool } from './tools.ts';

const MODEL = 'gpt-6-luna';

const SYSTEM_PROMPT = `You are the AI assistant of property managers who use DoorLoop.

Background agents do the actual work. Each job an agent handles is called a run.
When the property manager asks for something that belongs to a run, hand it to that run with ${ToolName.DelegateToRun}.
If it is unclear what they mean, ask them in your reply.`;

const agent = createAgent({
    model: new ChatOpenAI({ model: MODEL, reasoning: { effort: 'low' }, useResponsesApi: true }),
    tools: [delegateToRunTool],
    systemPrompt: SYSTEM_PROMPT,
});

const toAgentMessage = ({ role, content }: ChatMessage): BaseMessage =>
    role === 'user' ? new HumanMessage(content) : new AIMessage(content);

export const handleMessage = async (message: string, history: ChatMessage[] = []): Promise<string> => {
    const incomingMessage: ChatMessage = { role: 'user', content: message };
    const conversation = [...history, incomingMessage].map(toAgentMessage);
    const { messages } = await agent.invoke({ messages: conversation });

    return messages.at(-1)?.text ?? '';
};
