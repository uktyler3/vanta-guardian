"""Create or promote an administrator interactively. No passwords are stored in code or env.
Usage (from backend/): python -m scripts.create_admin admin@example.com
"""
import asyncio
import getpass
import sys
from core.db import db
from core.security import hash_password
from models import User, Workspace


async def main(email: str) -> None:
    email = email.strip().lower()
    doc = await db.users.find_one({"email": email})
    if doc:
        await db.users.update_one({"_id": doc["_id"]}, {"$set": {"role": "admin", "status": "active"}})
        print(f"Promoted existing account {email} to admin.")
        return
    pw = getpass.getpass("New admin password (min 10 chars, letters + numbers): ")
    if len(pw) < 10 or pw != getpass.getpass("Repeat password: "):
        sys.exit("Passwords do not match or are too short.")
    user = User(email=email, name="Administrator", password_hash=hash_password(pw), role="admin")
    await db.users.insert_one(user.to_mongo())
    await db.workspaces.insert_one(Workspace(owner_id=user.id, name="Admin workspace",
                                             members=[{"user_id": user.id, "role": "owner"}]).to_mongo())
    print(f"Created admin {email}.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python -m scripts.create_admin <email>")
    asyncio.run(main(sys.argv[1]))
