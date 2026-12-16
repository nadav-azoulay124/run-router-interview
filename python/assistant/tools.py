"""The assistant's tools. You can change this file, and add tools.
Keep delegate_to_run with its name and arguments, and keep it calling delegate_to_run from app.delegation:
the tests score those calls."""

from langchain.tools import tool

from app.delegation import delegate_to_run


@tool("delegate_to_run", parse_docstring=True)
def delegate_to_run_tool(run_id: str, instruction: str) -> str:
    """Hand an instruction to one run. The agent that owns the run carries it out.

    Args:
        run_id: The id of the run, for example run_4be1c9.
        instruction: What the run should do, in plain words.
    """
    return delegate_to_run(run_id, instruction)
