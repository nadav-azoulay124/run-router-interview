"""The assistant. You can change this file, and add files next to it in python/assistant.
Keep handle_message(message, history) as the entry point: the chat and the tests call it.
The runs are in run_service (python/app/db.py): run_service.get_runs(), run_service.get_run(run_id)."""

from langchain.agents import create_agent
from langchain_openai import ChatOpenAI

from assistant.tools import delegate_to_run_tool

MODEL = "gpt-6-luna"

SYSTEM_PROMPT = """You are the AI assistant of property managers who use DoorLoop.

Background agents do the actual work. Each job an agent handles is called a run.
When the property manager asks for something that belongs to a run, hand it to that run with delegate_to_run.
If it is unclear what they mean, ask them in your reply."""

agent = create_agent(
    model=ChatOpenAI(model=MODEL, reasoning={"effort": "low"}, use_responses_api=True),
    tools=[delegate_to_run_tool],
    system_prompt=SYSTEM_PROMPT,
)


def handle_message(message: str, history: list[dict[str, str]]) -> str:
    conversation = [*history, {"role": "user", "content": message}]
    result = agent.invoke({"messages": conversation})
    return result["messages"][-1].text
