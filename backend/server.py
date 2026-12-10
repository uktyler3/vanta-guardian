import asyncio
import logging
from contextlib import asynccontextmanager, suppress
from fastapi import APIRouter, FastAPI
from starlette.middleware.cors import CORSMiddleware
from core.config import APP_VERSION, CORS_ORIGINS
from core.db import client, ensure_indexes
from core.ratelimit import RateLimitMiddleware
from routers import account, admin, auth, conversations, system

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI):
    task = asyncio.create_task(ensure_indexes())
    yield
    task.cancel()
    with suppress(asyncio.CancelledError):
        await task
    client.close()


app = FastAPI(title="VANTA AI API", version=APP_VERSION, lifespan=lifespan)

api = APIRouter(prefix="/api")
for r in (auth.router, account.router, conversations.router, system.router, admin.router):
    api.include_router(r)
app.include_router(api)

app.add_middleware(RateLimitMiddleware)
app.add_middleware(CORSMiddleware, allow_credentials=True, allow_origins=CORS_ORIGINS,
                   allow_methods=["*"], allow_headers=["*"])


@app.middleware("http")
async def security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response
