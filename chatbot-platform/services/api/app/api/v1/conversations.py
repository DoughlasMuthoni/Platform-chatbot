from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_active_user
from app.core.database import get_db
from app.models import User
from app.repositories.conversation_repository import ConversationRepository
from app.schemas.conversation import ConversationDetail, ConversationListItem, MessageDetail

router = APIRouter(prefix="/conversations", tags=["conversations"])


@router.get("", response_model=list[ConversationListItem])
async def list_conversations(
    workspace_id: str,
    bot_id: str | None = None,
    status: str | None = None,
    skip: int = 0,
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_active_user),
):
    convs = await ConversationRepository.list_by_workspace(
        db, workspace_id, bot_id=bot_id, status=status, skip=skip, limit=limit
    )
    return [_to_list_item(c) for c in convs]


@router.get("/{conversation_id}", response_model=ConversationDetail)
async def get_conversation(
    conversation_id: str,
    workspace_id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_active_user),
):
    conv = await ConversationRepository.get_with_messages(db, conversation_id, workspace_id)
    if conv is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return ConversationDetail(
        **_to_list_item(conv).model_dump(),
        messages=[
            MessageDetail(
                id=m.id,
                role=m.role,
                content=m.content,
                retrieved_chunk_ids=m.retrieved_chunk_ids,
                was_grounded=m.was_grounded,
                model_used=m.model_used,
                latency_ms=m.latency_ms,
                created_at=m.created_at.isoformat(),
            )
            for m in sorted(conv.messages or [], key=lambda m: m.created_at)
        ],
    )


def _to_list_item(c) -> ConversationListItem:
    return ConversationListItem(
        id=c.id,
        bot_id=c.bot_id,
        session_id=c.session_id,
        status=c.status,
        message_count=c.message_count,
        visitor_domain=c.visitor_domain,
        started_at=c.started_at.isoformat(),
        last_message_at=c.last_message_at.isoformat() if c.last_message_at else None,
    )
