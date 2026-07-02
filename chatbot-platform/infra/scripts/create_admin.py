#!/usr/bin/env python3
"""Interactive script to create the first admin user on a fresh deployment."""
import asyncio
import getpass
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from dotenv import load_dotenv
load_dotenv()

from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings
from app.core.security import get_password_hash
from app.models import User, Organization, Workspace
from app.utils.ids import generate_uuid


async def create_admin():
    settings = get_settings()
    engine = create_async_engine(settings.DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    print("=== Create First Admin User ===\n")
    email = input("Email: ").strip()
    password = getpass.getpass("Password: ")
    full_name = input("Full name: ").strip()
    org_name = input("Organization name: ").strip()

    async with async_session() as db:
        # Check email not taken
        existing = await db.execute(select(User).where(User.email == email))
        if existing.scalar_one_or_none():
            print(f"Error: User with email {email} already exists.")
            return

        # Create org + workspace + user
        org = Organization(id=generate_uuid(), name=org_name, slug=org_name.lower().replace(" ", "-"))
        db.add(org)
        await db.flush()

        workspace = Workspace(
            id=generate_uuid(),
            organization_id=org.id,
            name=org_name,
            slug=org_name.lower().replace(" ", "-"),
        )
        db.add(workspace)
        await db.flush()

        user = User(
            id=generate_uuid(),
            organization_id=org.id,
            email=email,
            hashed_password=get_password_hash(password),
            full_name=full_name,
            role="owner",
            is_active=True,
        )
        db.add(user)
        await db.commit()

    print(f"\nAdmin user created: {email}")
    print(f"Organization: {org_name}")
    print(f"You can now log in at https://bot.waterabundanceafrica.org/login")
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(create_admin())
