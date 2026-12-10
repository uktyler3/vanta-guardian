import logging
import re
import secrets
from datetime import timedelta
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, EmailStr, Field, field_validator
from core.config import ADMIN_AUTO_PROMOTE, ADMIN_EMAIL, APP_URL
from core.db import db
from core.security import (audit, clear_session_cookie, client_ip, create_session, get_current_user,
                           hash_password, set_session_cookie, token_hash, verify_password)
from models import User, Workspace, now
from services import mailer

router = APIRouter(prefix="/auth", tags=["auth"])
log = logging.getLogger("vanta.auth")
MAX_ATTEMPTS, LOCK_MINUTES = 5, 15


def _strong(v: str) -> str:
    if not (re.search(r"[A-Za-z]", v) and re.search(r"\d", v)):
        raise ValueError("Password must contain letters and numbers.")
    return v


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)
    name: str = Field(min_length=1, max_length=80)
    account_type: Literal["personal", "business"] = "personal"

    @field_validator("password")
    @classmethod
    def check_pw(cls, v):
        return _strong(v)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ForgotIn(BaseModel):
    email: EmailStr


class ResetIn(BaseModel):
    token: str = Field(min_length=10, max_length=200)
    password: str = Field(min_length=10, max_length=128)

    @field_validator("password")
    @classmethod
    def check_pw(cls, v):
        return _strong(v)


@router.post("/register")
async def register(body: RegisterIn, request: Request, response: Response):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(409, "An account with this email already exists.")
    role = "user"
    if ADMIN_AUTO_PROMOTE and ADMIN_EMAIL and email == ADMIN_EMAIL and not await db.users.find_one({"role": "admin"}):
        role = "admin"
    user = User(email=email, name=body.name.strip(), password_hash=hash_password(body.password),
                role=role, account_type=body.account_type)
    await db.users.insert_one(user.to_mongo())
    ws = Workspace(owner_id=user.id, name=f"{user.name}'s workspace", type=body.account_type,
                   members=[{"user_id": user.id, "role": "owner"}])
    await db.workspaces.insert_one(ws.to_mongo())
    set_session_cookie(response, await create_session(user.id, request))
    await audit("auth.register", request, user.id, role=role)
    return {"user": user.public()}


@router.post("/login")
async def login(body: LoginIn, request: Request, response: Response):
    email = body.email.lower()
    key = f"{client_ip(request)}:{email}"
    attempt = await db.login_attempts.find_one({"_id": key})
    if attempt and attempt.get("locked_until") and attempt["locked_until"] > now():
        raise HTTPException(429, f"Too many failed attempts. Try again in {LOCK_MINUTES} minutes.")
    doc = await db.users.find_one({"email": email})
    if not doc or not verify_password(body.password, doc["password_hash"]):
        count = (attempt or {}).get("count", 0) + 1
        update = {"count": count, "updated_at": now()}
        if count >= MAX_ATTEMPTS:
            update.update(count=0, locked_until=now() + timedelta(minutes=LOCK_MINUTES))
        await db.login_attempts.update_one({"_id": key}, {"$set": update}, upsert=True)
        await audit("auth.login_failed", request, doc["_id"] if doc else None, email=email)
        raise HTTPException(401, "Incorrect email or password.")
    if doc.get("status") != "active":
        raise HTTPException(403, "This account is disabled.")
    await db.login_attempts.delete_one({"_id": key})
    user = User.from_mongo(doc)
    set_session_cookie(response, await create_session(user.id, request))
    await audit("auth.login", request, user.id)
    return {"user": user.public()}


@router.post("/logout")
async def logout(request: Request, response: Response, user: User = Depends(get_current_user)):
    await db.sessions.delete_one({"_id": request.state.session_id})
    clear_session_cookie(response)
    await audit("auth.logout", request, user.id)
    return {"ok": True}


@router.get("/me")
async def me(user: User = Depends(get_current_user)):
    return {"user": user.public()}


@router.post("/forgot-password")
async def forgot_password(body: ForgotIn, request: Request):
    email = body.email.lower()
    delivery = "email" if mailer.configured() else "not_configured"
    doc = await db.users.find_one({"email": email})
    if doc:
        token = secrets.token_urlsafe(32)
        await db.password_resets.insert_one({"_id": token_hash(token), "user_id": doc["_id"],
                                             "expires_at": now() + timedelta(hours=1), "used": False})
        link = f"{APP_URL}/reset-password?token={token}"
        if delivery == "email":
            try:
                await mailer.send(email, "Reset your VANTA AI password",
                                  f"Use this link within 1 hour to reset your password:\n{link}\n\n"
                                  "If you did not request this, ignore this email.")
            except Exception as exc:
                log.error("Reset email failed: %s", exc)
        else:
            log.warning("SMTP not configured. Password reset link for %s: %s", email, link)
        await audit("auth.reset_requested", request, doc["_id"])
    return {"ok": True, "delivery": delivery}


@router.post("/reset-password")
async def reset_password(body: ResetIn, request: Request):
    rec = await db.password_resets.find_one({"_id": token_hash(body.token)})
    if not rec or rec.get("used") or rec["expires_at"] < now():
        raise HTTPException(400, "This reset link is invalid or has expired.")
    await db.users.update_one({"_id": rec["user_id"]},
                              {"$set": {"password_hash": hash_password(body.password), "updated_at": now()}})
    await db.password_resets.update_one({"_id": rec["_id"]}, {"$set": {"used": True}})
    await db.sessions.delete_many({"user_id": rec["user_id"]})
    await audit("auth.password_reset", request, rec["user_id"])
    return {"ok": True}
