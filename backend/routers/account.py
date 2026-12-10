from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
from core.db import db
from core.security import audit, clear_session_cookie, get_current_user, verify_password
from models import Preferences, User, now

router = APIRouter(prefix="/account", tags=["account"])


class ProfileIn(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=80)
    account_type: Optional[Literal["personal", "business"]] = None


class DeleteIn(BaseModel):
    password: str = Field(min_length=1, max_length=128)


def _clean(docs: list[dict]) -> list[dict]:
    out = []
    for d in docs:
        d = dict(d)
        d["id"] = d.pop("_id")
        d.pop("password_hash", None)
        out.append(d)
    return out


@router.patch("/profile")
async def update_profile(body: ProfileIn, user: User = Depends(get_current_user)):
    changes = body.model_dump(exclude_none=True)
    if changes:
        changes["updated_at"] = now()
        await db.users.update_one({"_id": user.id}, {"$set": changes})
    doc = await db.users.find_one({"_id": user.id})
    return {"user": User.from_mongo(doc).public()}


@router.put("/preferences")
async def update_preferences(body: Preferences, user: User = Depends(get_current_user)):
    await db.users.update_one({"_id": user.id}, {"$set": {"preferences": body.model_dump(), "updated_at": now()}})
    return {"preferences": body.model_dump()}


@router.get("/activity")
async def activity(user: User = Depends(get_current_user)):
    docs = await db.audit_logs.find({"user_id": user.id}).sort("created_at", -1).limit(30).to_list(30)
    sessions = await db.sessions.count_documents({"user_id": user.id})
    return {"events": _clean(docs), "active_sessions": sessions}


@router.get("/export")
async def export_data(request: Request, user: User = Depends(get_current_user)):
    convs = await db.conversations.find({"user_id": user.id}).to_list(None)
    msgs = await db.messages.find({"user_id": user.id}).sort("created_at", 1).to_list(None)
    wss = await db.workspaces.find({"owner_id": user.id}).to_list(None)
    logs = await db.audit_logs.find({"user_id": user.id}).to_list(None)
    await audit("account.export", request, user.id)
    return {"exported_at": now(), "user": user.public(), "workspaces": _clean(wss),
            "conversations": _clean(convs), "messages": _clean(msgs), "activity": _clean(logs)}


@router.delete("")
async def delete_account(body: DeleteIn, request: Request, response: Response, user: User = Depends(get_current_user)):
    if not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Password is incorrect.")
    if user.role == "admin" and await db.users.count_documents({"role": "admin"}) <= 1:
        raise HTTPException(400, "You are the only administrator. Promote another admin before deleting this account.")
    for coll, field in (("messages", "user_id"), ("conversations", "user_id"), ("sessions", "user_id"),
                        ("workspaces", "owner_id"), ("audit_logs", "user_id")):
        await db[coll].delete_many({field: user.id})
    await db.users.delete_one({"_id": user.id})
    await audit("account.deleted", request, None, deleted_user=user.id)
    clear_session_cookie(response)
    return {"ok": True}
