import hashlib
import secrets
from datetime import timedelta
from typing import Optional
import bcrypt
from fastapi import Depends, HTTPException, Request, Response
from core.config import COOKIE_DOMAIN, COOKIE_NAME, COOKIE_SAMESITE, COOKIE_SECURE, SESSION_DAYS
from core.db import db
from models import AuditLog, User, now


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt(12)).decode()


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except ValueError:
        return False


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for")
    return fwd.split(",")[0].strip() if fwd else (request.client.host if request.client else "unknown")


async def audit(action: str, request: Optional[Request] = None, user_id: Optional[str] = None, **meta) -> None:
    log = AuditLog(user_id=user_id, action=action, ip=client_ip(request) if request else None, meta=meta)
    await db.audit_logs.insert_one(log.to_mongo())


async def create_session(user_id: str, request: Request) -> str:
    token = secrets.token_urlsafe(32)
    await db.sessions.insert_one({
        "_id": token_hash(token), "user_id": user_id, "created_at": now(),
        "expires_at": now() + timedelta(days=SESSION_DAYS),
        "ip": client_ip(request), "user_agent": request.headers.get("user-agent", "")[:200],
    })
    return token


def set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(COOKIE_NAME, token, max_age=SESSION_DAYS * 86400, httponly=True,
                        secure=COOKIE_SECURE, samesite=COOKIE_SAMESITE, domain=COOKIE_DOMAIN, path="/")


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(COOKIE_NAME, domain=COOKIE_DOMAIN, path="/")


def _request_token(request: Request) -> Optional[str]:
    token = request.cookies.get(COOKIE_NAME)
    auth = request.headers.get("authorization", "")
    if not token and auth.lower().startswith("bearer "):
        token = auth[7:].strip()
    return token


async def get_current_user(request: Request) -> User:
    token = _request_token(request)
    if not token:
        raise HTTPException(401, "Not authenticated")
    session = await db.sessions.find_one({"_id": token_hash(token)})
    if not session or session["expires_at"] < now():
        raise HTTPException(401, "Session expired")
    doc = await db.users.find_one({"_id": session["user_id"]})
    if not doc or doc.get("status") != "active":
        raise HTTPException(401, "Account unavailable")
    request.state.session_id = session["_id"]
    return User.from_mongo(doc)


async def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(403, "Administrator access required")
    return user
