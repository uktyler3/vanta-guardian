import logging
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel
from core.config import MONGO_URL, DB_NAME

client = AsyncIOMotorClient(MONGO_URL, tz_aware=True)
db = client[DB_NAME]

# Acts as the schema migration: every queried field is indexed here.
INDEXES: dict[str, list[IndexModel]] = {
    "users": [IndexModel([("email", ASCENDING)], name="email_unique", unique=True),
              IndexModel([("role", ASCENDING)], name="role")],
    "sessions": [IndexModel([("user_id", ASCENDING)], name="user_id"),
                 IndexModel([("expires_at", ASCENDING)], name="ttl", expireAfterSeconds=0)],
    "password_resets": [IndexModel([("expires_at", ASCENDING)], name="ttl", expireAfterSeconds=0)],
    "login_attempts": [IndexModel([("updated_at", ASCENDING)], name="ttl", expireAfterSeconds=3600)],
    "workspaces": [IndexModel([("owner_id", ASCENDING)], name="owner_id")],
    "conversations": [IndexModel([("user_id", ASCENDING), ("updated_at", DESCENDING)], name="user_updated")],
    "messages": [IndexModel([("conversation_id", ASCENDING), ("created_at", ASCENDING)], name="conv_created"),
                 IndexModel([("user_id", ASCENDING)], name="user_id")],
    "audit_logs": [IndexModel([("user_id", ASCENDING), ("created_at", DESCENDING)], name="user_created"),
                   IndexModel([("created_at", DESCENDING)], name="created")],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logging.getLogger(__name__).error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)
