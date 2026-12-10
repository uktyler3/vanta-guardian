import time
from collections import defaultdict, deque
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse
from core.config import AUTH_RATE_LIMIT_PER_MIN, RATE_LIMIT_PER_MIN

AUTH_PATHS = ("/api/auth/login", "/api/auth/register", "/api/auth/forgot-password", "/api/auth/reset-password")


class RateLimitMiddleware(BaseHTTPMiddleware):
    """In-memory sliding window per IP (single instance). Swap for Redis when scaling horizontally."""

    def __init__(self, app):
        super().__init__(app)
        self.hits: dict[str, deque] = defaultdict(deque)

    async def dispatch(self, request, call_next):
        path = request.url.path
        if not path.startswith("/api") or request.method == "OPTIONS":
            return await call_next(request)
        fwd = request.headers.get("x-forwarded-for")
        ip = fwd.split(",")[0].strip() if fwd else (request.client.host if request.client else "unknown")
        is_auth = path in AUTH_PATHS
        key, limit = (f"a:{ip}", AUTH_RATE_LIMIT_PER_MIN) if is_auth else (f"g:{ip}", RATE_LIMIT_PER_MIN)
        q, t = self.hits[key], time.monotonic()
        while q and t - q[0] > 60:
            q.popleft()
        if len(q) >= limit:
            return JSONResponse({"detail": "Too many requests. Please slow down and try again shortly."}, status_code=429)
        q.append(t)
        return await call_next(request)
