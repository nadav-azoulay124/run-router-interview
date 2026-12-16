"""Lets the chat page and the tests (in typescript/src/app) run the Python assistant.

The TypeScript app starts it with `--lang python`:
    python -m app.server --runs <runs file> --port 0
It prints `READY <port>`, then answers POST /turn {message, history} with
{reply, actions, modelCalls, error}.
"""

import argparse
import importlib
import json
import traceback
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from typing import Any, Callable

from app.db import action_service, run_service
from app.model_calls import model_call_service

HandleMessage = Callable[[str, list[dict[str, str]]], str]


def run_turn(handle_message: HandleMessage, body: dict[str, Any]) -> dict[str, Any]:
    action_count_before = len(action_service.get_actions())
    model_call_count_before = len(model_call_service.get_calls())
    reply = ""
    error = None
    try:
        reply = handle_message(body["message"], body.get("history", []))
    except Exception as caught:  # the turn's error is reported to the app, not raised
        traceback.print_exc()
        error = f"{type(caught).__name__}: {caught}"
    return {
        "reply": reply,
        "actions": action_service.get_actions()[action_count_before:],
        "modelCalls": model_call_service.get_calls()[model_call_count_before:],
        "error": error,
    }


def make_handler(handle_message: HandleMessage) -> type[BaseHTTPRequestHandler]:
    class TurnHandler(BaseHTTPRequestHandler):
        def do_POST(self) -> None:
            if self.path != "/turn":
                self.send_error(404)
                return
            body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            payload = json.dumps(run_turn(handle_message, body)).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

        def log_message(self, *args: Any) -> None:
            pass

    return TurnHandler


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--runs", required=True, type=Path)
    parser.add_argument("--port", type=int, default=0)
    args = parser.parse_args()

    # Runs are loaded before the assistant is imported, so it can read them when it starts.
    run_service.load(args.runs)
    handle_message: HandleMessage = importlib.import_module("assistant.agent").handle_message

    server = HTTPServer(("127.0.0.1", args.port), make_handler(handle_message))
    print(f"READY {server.server_address[1]}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
