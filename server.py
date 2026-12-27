#!/usr/bin/env python3
"""Zero-dependency local server for the portfolio and DeckWise AI endpoint.

Supports FreeLLMAPI (OpenAI-compatible /v1/chat/completions) and Gemini Interactions API.

Usage:
    python3 server.py
"""

import json
import os
import posixpath
import re
import urllib.error
import urllib.parse
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1/interactions"
GEMINI_MODEL = "gemini-helium"
DEFAULT_FREELLM_BASE_URL = "http://localhost:3001/v1"
DEFAULT_FREELLM_MODEL = "auto"
MAX_BODY_BYTES = 100_000
BLOCKED_NAMES = {".env", ".env.example", ".env.local", ".gitignore", "server.py"}

SYSTEM_PROMPT = (
    "You are a concise study tutor creating accurate Q&A flashcards from the user's input. "
    "Each card must have one clear, specific question and one direct, self-contained answer. "
    "Base cards strictly on the provided notes; if the input is only a short topic name, "
    "create accurate foundational flashcards for that topic. "
    'Respond ONLY with valid JSON matching: {"cards": [{"question": "...", "answer": "..."}]}.'
)


def load_dotenv(path: Path) -> None:
    if not path.is_file():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
            value = value[1:-1]
        if key and key not in os.environ:
            os.environ[key] = value


def parse_cards_json(raw_text: str) -> list[dict]:
    text = raw_text.strip()
    if not text:
        raise ValueError("The AI returned an empty response. Try adding more detail.")

    cleaned = re.sub(r"^```(?:json)?\s*", "", text, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned).strip()

    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError:
        # Fallback: extract outermost JSON object if the model wrapped it in prose.
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start == -1 or end == -1 or end <= start:
            raise ValueError("The AI response was not valid JSON. Try again.")
        parsed = json.loads(cleaned[start : end + 1])

    raw_cards = parsed.get("cards") if isinstance(parsed, dict) else None
    if not isinstance(raw_cards, list):
        raise ValueError("Unexpected AI response format.")

    valid = []
    for item in raw_cards:
        if not isinstance(item, dict):
            continue
        q = item.get("question")
        a = item.get("answer")
        if isinstance(q, str) and isinstance(a, str) and q.strip() and a.strip():
            valid.append({"question": q.strip(), "answer": a.strip()})

    if not valid:
        raise ValueError("No valid flashcards were returned. Try rephrasing your input.")
    return valid


def call_freellm(source_text: str, count: int, difficulty: str, api_key: str) -> list[dict]:
    base_url = os.environ.get("FREELLM_BASE_URL", DEFAULT_FREELLM_BASE_URL).strip().rstrip("/")
    model = os.environ.get("FREELLM_MODEL", DEFAULT_FREELLM_MODEL).strip() or DEFAULT_FREELLM_MODEL
    endpoint = f"{base_url}/chat/completions"

    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {
                "role": "user",
                "content": (
                    f"Generate exactly {count} study flashcards (difficulty: {difficulty}) "
                    f"from this material:\n\n{source_text}"
                ),
            },
        ],
        "temperature": 0.4,
    }

    req = urllib.request.Request(
        endpoint,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
        },
        method="POST",
    )

    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    choices = data.get("choices")
    if not isinstance(choices, list) or not choices:
        raise ValueError("FreeLLMAPI returned no choices.")
    message = choices[0].get("message", {}) if isinstance(choices[0], dict) else {}
    content = message.get("content", "")
    if isinstance(content, list):
        content = "".join(
            part.get("text", "") for part in content if isinstance(part, dict)
        )
    if not isinstance(content, str):
        content = str(content)

    return parse_cards_json(content)


def extract_gemini_text(data: dict) -> str:
    steps = data.get("steps")
    if not isinstance(steps, list):
        return ""
    collecting = False
    chunks: list[str] = []
    for step in reversed(steps):
        if isinstance(step, dict) and step.get("type") == "model_output":
            collecting = True
            content = step.get("content")
            if isinstance(content, list):
                for part in reversed(content):
                    if isinstance(part, dict) and part.get("type") == "text":
                        text = part.get("text")
                        if isinstance(text, str):
                            chunks.append(text)
        elif collecting:
            break
    chunks.reverse()
    return "".join(chunks)


def call_gemini(source_text: str, count: int, difficulty: str, api_key: str) -> list[dict]:
    payload = {
        "model": GEMINI_MODEL,
        "store": False,
        "system_instruction": SYSTEM_PROMPT,
        "input": (
            f"Generate {count} study flashcards (difficulty: {difficulty}) from this material:\n\n"
            f"{source_text}"
        ),
        "response_format": {
            "type": "text",
            "mime_type": "application/json",
            "schema": {
                "type": "object",
                "properties": {
                    "cards": {
                        "type": "array",
                        "minItems": count,
                        "maxItems": count,
                        "items": {
                            "type": "object",
                            "properties": {
                                "question": {"type": "string"},
                                "answer": {"type": "string"},
                            },
                            "required": ["question", "answer"],
                        },
                    }
                },
                "required": ["cards"],
            },
        },
    }

    req = urllib.request.Request(
        GEMINI_ENDPOINT,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        method="POST",
    )

    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    return parse_cards_json(extract_gemini_text(data))


def select_provider() -> tuple[str, str]:
    forced = os.environ.get("AI_PROVIDER", "").strip().lower()
    freellm_key = os.environ.get("FREELLM_API_KEY", "").strip()
    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()

    if forced == "freellm":
        return ("freellm", freellm_key)
    if forced == "gemini":
        return ("gemini", gemini_key)
    if freellm_key:
        return ("freellm", freellm_key)
    if gemini_key:
        return ("gemini", gemini_key)
    return ("", "")


class PortfolioHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def _send_json(self, status: int, body: dict) -> None:
        encoded = json.dumps(body).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)

    def _is_blocked_path(self) -> bool:
        parsed_path = posixpath.normpath(urllib.parse.unquote(urllib.parse.urlsplit(self.path).path))
        parts = [p for p in parsed_path.split("/") if p]
        return any(p.startswith(".") or p in BLOCKED_NAMES for p in parts)

    def do_GET(self) -> None:
        if self._is_blocked_path():
            self.send_error(404, "Not found")
            return
        super().do_GET()

    def do_HEAD(self) -> None:
        if self._is_blocked_path():
            self.send_error(404, "Not found")
            return
        super().do_HEAD()

    def do_POST(self) -> None:
        path = urllib.parse.urlsplit(self.path).path
        if path != "/api/generate":
            self._send_json(404, {"error": "Endpoint not found."})
            return

        provider, api_key = select_provider()
        if not api_key:
            self._send_json(
                503,
                {
                    "error": (
                        "Server AI key is not configured. Set FREELLM_API_KEY (or GEMINI_API_KEY) "
                        "in your local .env file and restart server.py."
                    )
                },
            )
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self._send_json(400, {"error": "Invalid Content-Length."})
            return

        if length <= 0 or length > MAX_BODY_BYTES:
            self._send_json(400, {"error": "Request body is empty or too large."})
            return

        try:
            body = json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self._send_json(400, {"error": "Invalid JSON body."})
            return

        source_text = str(body.get("sourceText", "")).strip()
        if not source_text:
            self._send_json(400, {"error": "Paste some notes or a topic first."})
            return

        try:
            count = int(body.get("count", 5))
        except (TypeError, ValueError):
            count = 5
        count = max(1, min(15, count))

        difficulty = str(body.get("difficulty", "mixed")).strip().lower()
        if difficulty not in {"mixed", "beginner", "intermediate", "exam prep"}:
            difficulty = "mixed"

        try:
            if provider == "freellm":
                cards = call_freellm(source_text, count, difficulty, api_key)
            else:
                cards = call_gemini(source_text, count, difficulty, api_key)
            self._send_json(200, {"cards": cards})
        except urllib.error.HTTPError as err:
            message = f"AI provider request failed (HTTP {err.code})."
            try:
                err_body = json.loads(err.read().decode("utf-8"))
                err_field = err_body.get("error")
                if isinstance(err_field, dict) and isinstance(err_field.get("message"), str):
                    message = err_field["message"].strip() or message
                elif isinstance(err_field, str) and err_field.strip():
                    message = err_field.strip()
            except Exception:
                pass
            self._send_json(502, {"error": message})
        except urllib.error.URLError:
            hint = (
                " Make sure your FreeLLMAPI router is running at FREELLM_BASE_URL."
                if provider == "freellm"
                else " Check your internet connection."
            )
            self._send_json(502, {"error": f"Could not reach the AI provider.{hint}"})
        except (ValueError, json.JSONDecodeError) as err:
            self._send_json(502, {"error": str(err)})


def main() -> None:
    load_dotenv(ROOT / ".env")
    provider, api_key = select_provider()
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer(("127.0.0.1", port), PortfolioHandler)
    status = provider if api_key else "none (set FREELLM_API_KEY or GEMINI_API_KEY in .env)"
    print(f"Serving at http://127.0.0.1:{port}  |  AI provider: {status}")
    print(f"DeckWise:  http://127.0.0.1:{port}/starter-kit/deckwise/deckwise-index.html")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
