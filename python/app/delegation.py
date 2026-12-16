"""Hands an instruction to a run and records it. The tests score what is recorded here,
so every delegate_to_run tool must call this function."""

from app.db import action_service, run_service


def delegate_to_run(run_id: str, instruction: str) -> str:
    if run_service.get_run(run_id) is None:
        return f"Error: there is no run with id {run_id}."
    action_service.record_action({"tool": "delegate_to_run", "runId": run_id, "instruction": instruction})
    return f"Delegated to {run_id}."
