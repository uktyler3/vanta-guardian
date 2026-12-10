import time
from fastapi import APIRouter, Depends, HTTPException
from core.config import APP_VERSION
from core.db import db
from core.security import get_current_user
from models import User
from services import ai_gateway, mailer
from services.modules import MODULES

router = APIRouter(tags=["system"])
STARTED = time.time()


async def db_status() -> dict:
    try:
        t = time.perf_counter()
        await db.command("ping")
        return {"state": "online", "latency_ms": round((time.perf_counter() - t) * 1000, 1)}
    except Exception as exc:
        return {"state": "offline", "detail": type(exc).__name__}


@router.get("/health")
async def health():
    return {"ok": True, "version": APP_VERSION}


@router.get("/system/status")
async def system_status(user: User = Depends(get_current_user)):
    return {"version": APP_VERSION, "uptime_seconds": int(time.time() - STARTED), "api": {"state": "online"},
            "database": await db_status(), "ai_engine": await ai_gateway.status(),
            "email": {"state": "configured" if mailer.configured() else "not_configured"}}


@router.get("/system/modules")
async def modules(user: User = Depends(get_current_user)):
    return {"modules": MODULES}


@router.get("/system/modules/{mid}")
async def module(mid: str, user: User = Depends(get_current_user)):
    for m in MODULES:
        if m["id"] == mid:
            return {"module": m}
    raise HTTPException(404, "Section not found")
