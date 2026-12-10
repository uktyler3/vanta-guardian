"""Provider-agnostic AI gateway. Speaks the OpenAI-compatible API exposed by Ollama, llama.cpp server,
LM Studio, vLLM, LiteLLM or OmniRoute. Swap the endpoint via env without code changes."""
import httpx
from core.config import AI_API_KEY, AI_BASE_URL, AI_MODEL, AI_PROVIDER_NAME, AI_TIMEOUT

SYSTEM_PROMPT = (
    "You are VANTA, the central intelligence of VANTA AI by VANTA TECH. Be precise, capable and calm. "
    "Never claim to have executed an action, used a tool or accessed data unless that actually happened in this "
    "conversation. If a capability is not available, say so plainly."
)


class AIUnavailable(Exception):
    pass


def _headers() -> dict:
    return {"Authorization": f"Bearer {AI_API_KEY}"} if AI_API_KEY else {}


def configured() -> bool:
    return bool(AI_BASE_URL and AI_MODEL)


async def status() -> dict:
    base = {"provider": AI_PROVIDER_NAME, "model": AI_MODEL or None, "endpoint_configured": bool(AI_BASE_URL)}
    if not configured():
        return {**base, "state": "not_configured",
                "detail": "No AI engine connected. Set AI_PROVIDER_BASE_URL and AI_DEFAULT_MODEL on the server."}
    try:
        async with httpx.AsyncClient(timeout=4) as client:
            r = await client.get(f"{AI_BASE_URL}/models", headers=_headers())
            r.raise_for_status()
            models = [m.get("id") for m in r.json().get("data", [])][:50]
        return {**base, "state": "online", "models": models}
    except Exception as exc:
        return {**base, "state": "unreachable", "detail": f"AI engine did not respond: {type(exc).__name__}"}


async def chat(history: list[dict]) -> dict:
    if not configured():
        raise AIUnavailable("not_configured")
    payload = {"model": AI_MODEL, "messages": [{"role": "system", "content": SYSTEM_PROMPT}] + history, "stream": False}
    try:
        async with httpx.AsyncClient(timeout=AI_TIMEOUT) as client:
            r = await client.post(f"{AI_BASE_URL}/chat/completions", json=payload, headers=_headers())
            r.raise_for_status()
            data = r.json()
    except Exception as exc:
        raise AIUnavailable(f"unreachable:{type(exc).__name__}") from exc
    return {"content": data["choices"][0]["message"]["content"], "model": data.get("model", AI_MODEL),
            "usage": data.get("usage", {})}
