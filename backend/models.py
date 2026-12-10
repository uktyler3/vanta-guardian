import uuid
from datetime import datetime, timezone
from typing import Annotated, Any, Literal, Optional
from bson import ObjectId
from pydantic import BaseModel, BeforeValidator, ConfigDict, Field


def _to_str(v: Any) -> str:
    return str(v) if isinstance(v, ObjectId) else v


PyObjectId = Annotated[str, BeforeValidator(_to_str)]


def now() -> datetime:
    return datetime.now(timezone.utc)


class BaseDocument(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: PyObjectId = Field(default_factory=lambda: str(uuid.uuid4()))

    def to_mongo(self) -> dict:
        d = self.model_dump()
        d["_id"] = d.pop("id")
        return d

    @classmethod
    def from_mongo(cls, doc: dict):
        d = dict(doc)
        d["id"] = d.pop("_id")
        return cls(**d)


class Preferences(BaseModel):
    graphics_quality: Literal["auto", "low", "medium", "high"] = "auto"
    reduced_motion: bool = False
    assistant_tone: Literal["balanced", "concise", "detailed"] = "balanced"


class User(BaseDocument):
    email: str
    name: str
    password_hash: str
    role: Literal["user", "admin"] = "user"
    account_type: Literal["personal", "business"] = "personal"
    status: Literal["active", "disabled"] = "active"
    preferences: Preferences = Field(default_factory=Preferences)
    created_at: datetime = Field(default_factory=now)
    updated_at: datetime = Field(default_factory=now)

    def public(self) -> dict:
        return self.model_dump(exclude={"password_hash"})


class Workspace(BaseDocument):
    owner_id: str
    name: str
    type: Literal["personal", "business"] = "personal"
    members: list[dict] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=now)


class Conversation(BaseDocument):
    user_id: str
    workspace_id: Optional[str] = None
    title: str = "New conversation"
    message_count: int = 0
    created_at: datetime = Field(default_factory=now)
    updated_at: datetime = Field(default_factory=now)


class Message(BaseDocument):
    conversation_id: str
    user_id: str
    role: Literal["user", "assistant", "system"]
    kind: Literal["text", "notice"] = "text"
    content: str
    blocks: list[dict] = Field(default_factory=list)
    meta: dict = Field(default_factory=dict)
    created_at: datetime = Field(default_factory=now)


class AuditLog(BaseDocument):
    user_id: Optional[str] = None
    action: str
    ip: Optional[str] = None
    meta: dict = Field(default_factory=dict)
    created_at: datetime = Field(default_factory=now)
