from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from core.db import db
from core.security import get_current_user
from models import Conversation, Message, User, now
from services import ai_gateway

router = APIRouter(prefix="/conversations", tags=["conversations"])
HISTORY_LIMIT = 30


class CreateIn(BaseModel):
    title: Optional[str] = Field(None, max_length=120)


class RenameIn(BaseModel):
    title: str = Field(min_length=1, max_length=120)


class MessageIn(BaseModel):
    content: str = Field(min_length=1, max_length=8000)


async def _owned(cid: str, user: User) -> Conversation:
    doc = await db.conversations.find_one({"_id": cid, "user_id": user.id})
    if not doc:
        raise HTTPException(404, "Conversation not found")
    return Conversation.from_mongo(doc)


@router.get("")
async def list_conversations(user: User = Depends(get_current_user)):
    docs = await db.conversations.find({"user_id": user.id}).sort("updated_at", -1).limit(200).to_list(200)
    return {"conversations": [Conversation.from_mongo(d).model_dump() for d in docs]}


@router.post("")
async def create_conversation(body: CreateIn, user: User = Depends(get_current_user)):
    ws = await db.workspaces.find_one({"owner_id": user.id})
    conv = Conversation(user_id=user.id, workspace_id=ws["_id"] if ws else None, title=body.title or "New conversation")
    await db.conversations.insert_one(conv.to_mongo())
    return {"conversation": conv.model_dump()}


@router.get("/{cid}")
async def get_conversation(cid: str, user: User = Depends(get_current_user)):
    conv = await _owned(cid, user)
    docs = await db.messages.find({"conversation_id": cid, "user_id": user.id}).sort("created_at", 1).to_list(1000)
    return {"conversation": conv.model_dump(), "messages": [Message.from_mongo(d).model_dump() for d in docs]}


@router.patch("/{cid}")
async def rename_conversation(cid: str, body: RenameIn, user: User = Depends(get_current_user)):
    await _owned(cid, user)
    await db.conversations.update_one({"_id": cid}, {"$set": {"title": body.title, "updated_at": now()}})
    return {"ok": True}


@router.delete("/{cid}")
async def delete_conversation(cid: str, user: User = Depends(get_current_user)):
    await _owned(cid, user)
    await db.messages.delete_many({"conversation_id": cid, "user_id": user.id})
    await db.conversations.delete_one({"_id": cid})
    return {"ok": True}


def _notice(reason: str) -> str:
    if reason == "not_configured":
        return ("Your message is saved, but no AI engine is connected yet, so VANTA cannot reply. "
                "Connect your own local AI server (Ollama, llama.cpp or OmniRoute) in the server settings to enable replies.")
    return "Your message is saved, but the connected AI engine did not respond. Check that your AI server is running and reachable."


@router.post("/{cid}/messages")
async def send_message(cid: str, body: MessageIn, user: User = Depends(get_current_user)):
    conv = await _owned(cid, user)
    user_msg = Message(conversation_id=cid, user_id=user.id, role="user", content=body.content.strip())
    await db.messages.insert_one(user_msg.to_mongo())

    recent = await db.messages.find({"conversation_id": cid, "user_id": user.id, "kind": "text"}) \
        .sort("created_at", -1).limit(HISTORY_LIMIT).to_list(HISTORY_LIMIT)
    history = [{"role": m["role"], "content": m["content"]} for m in reversed(recent) if m["role"] in ("user", "assistant")]
    try:
        result = await ai_gateway.chat(history)
        reply = Message(conversation_id=cid, user_id=user.id, role="assistant", content=result["content"],
                        meta={"model": result["model"], "usage": result["usage"]})
    except ai_gateway.AIUnavailable as exc:
        reason = str(exc).split(":")[0]
        reply = Message(conversation_id=cid, user_id=user.id, role="system", kind="notice",
                        content=_notice(reason), meta={"reason": reason})
    await db.messages.insert_one(reply.to_mongo())

    update = {"updated_at": now()}
    if conv.message_count == 0 and conv.title == "New conversation":
        update["title"] = body.content.strip()[:60]
    await db.conversations.update_one({"_id": cid}, {"$set": update, "$inc": {"message_count": 2}})
    return {"user_message": user_msg.model_dump(), "reply": reply.model_dump(), "title": update.get("title", conv.title)}
