"""The runs, and what the assistant handed to them. The bridge server reads both."""

import json
from pathlib import Path

Run = dict[str, str]
Action = dict[str, str]


# Runs have no status field, so "open" is read from the summary text.
def is_run_open(run: Run) -> bool:
    return "still open" in run["summary"]


class RunService:
    def __init__(self) -> None:
        self._runs_by_id: dict[str, Run] = {}

    def load(self, runs_path: Path) -> None:
        runs: list[Run] = json.loads(runs_path.read_text())
        self._runs_by_id = {run["id"]: run for run in runs}

    def get_runs(self) -> list[Run]:
        return list(self._runs_by_id.values())

    def get_run(self, run_id: str) -> Run | None:
        return self._runs_by_id.get(run_id)


class ActionService:
    def __init__(self) -> None:
        self._actions: list[Action] = []

    def record_action(self, action: Action) -> None:
        self._actions.append(action)

    def get_actions(self) -> list[Action]:
        return list(self._actions)


run_service = RunService()
action_service = ActionService()
