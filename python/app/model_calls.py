"""Records what the model is sent and what it answers, so a test run can show what the agent saw.
It wraps the HTTP client the OpenAI SDK sends with (httpx2 in OpenAI 3, httpx before), so it catches
every OpenAI call (Responses or Chat Completions), however the code around the model changes."""

import importlib
import json
import re
from typing import Any

ModelCall = dict[str, Any]

MODEL_PATH = re.compile(r"/(responses|chat/completions)$")
HTTP_CLIENT_MODULES = ("httpx2", "httpx")


class ModelCallService:
    def __init__(self) -> None:
        self._calls: list[ModelCall] = []

    def record_call(self, call: ModelCall) -> None:
        self._calls.append(call)

    def get_calls(self) -> list[ModelCall]:
        return list(self._calls)


model_call_service = ModelCallService()


def _read_json(content: bytes) -> Any:
    try:
        return json.loads(content)
    except ValueError:
        return None


def _record_model_calls(client_class: Any) -> None:
    original_send = client_class.send

    def recording_send(self: Any, request: Any, **kwargs: Any) -> Any:
        response = original_send(self, request, **kwargs)
        if MODEL_PATH.search(request.url.path):
            response.read()
            model_call_service.record_call({"request": _read_json(request.content), "response": _read_json(response.content)})
        return response

    client_class.send = recording_send


for module_name in HTTP_CLIENT_MODULES:
    try:
        _record_model_calls(importlib.import_module(module_name).Client)
    except ImportError:
        continue
