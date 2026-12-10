import time
from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel
from core.config import AI_BASE_URL, AI_MODEL, AI_PROVIDER_NAME, APP_VERSION
from core.db import db
from core.security import audit, require_admin
from models import User
from routers.system import STARTED, db_status
from services import ai_gateway, mailer

router = APIRouter(prefix="/admin", tags=["admin"])


class UserUpdate(BaseModel):
    role: Optional[Literal["user", "admin"]] = None
    status: Optional[Literal["active", "disabled"]] = None


@router.get("/overview")
async def overview(admin: User = Depends(require_admin)):
    counts = {c: await db[c].count_documents({}) for c in ("users", "workspaces", "conversations", "messages", "sessions")}
    return {"version": APP_VERSION, "uptime_seconds": int(time.time() - STARTED), "counts": counts,
            "database": await db_status(), "ai_engine": await ai_gateway.status(),
            "ai_config": {"provider": AI_PROVIDER_NAME, "endpoint": AI_BASE_URL or None, "model": AI_MODEL or None},
            "email": {"state": "configured" if mailer.configured() else "not_configured"}}


@router.get("/users")
async def list_users(admin: User = Depends(require_admin), skip: int = Query(0, ge=0), limit: int = Query(50, ge=1, le=200)):
    docs = await db.users.find({}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return {"users": [User.from_mongo(d).public() for d in docs], "total": await db.users.count_documents({})}


@router.patch("/users/{uid}")
async def update_user(uid: str, body: UserUpdate, request: Request, admin: User = Depends(require_admin)):
    target = await db.users.find_one({"_id": uid})
    if not target:
        raise HTTPException(404, "User not found")
    changes = body.model_dump(exclude_none=True)
    demoting = target["role"] == "admin" and (changes.get("role") == "user" or changes.get("status") == "disabled")
    if demoting and await db.users.count_documents({"role": "admin", "status": "active"}) <= 1:
        raise HTTPException(400, "At least one active administrator is required.")
    if changes:
        await db.users.update_one({"_id": uid}, {"$set": changes})
        if changes.get("status") == "disabled":
            await db.sessions.delete_many({"user_id": uid})
        await audit("admin.user_updated", request, admin.id, target=uid, **changes)
    return {"user": User.from_mongo(await db.users.find_one({"_id": uid})).public()}


@router.get("/audit")
async def audit_log(admin: User = Depends(require_admin), limit: int = Query(100, ge=1, le=500)):
    docs = await db.audit_logs.find({}).sort("created_at", -1).limit(limit).to_list(limit)
    for d in docs:
        d["id"] = d.pop("_id")
    return {"events": docs}
