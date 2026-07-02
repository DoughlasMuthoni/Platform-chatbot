from __future__ import annotations
from pydantic import BaseModel, Field


class FaqPair(BaseModel):
    question: str = Field(..., min_length=1)
    answer: str = Field(..., min_length=1)


class TextSourceCreate(BaseModel):
    bot_id: str
    workspace_id: str
    name: str = Field(..., min_length=1)
    content: str = Field(..., min_length=10)


class FaqSourceCreate(BaseModel):
    bot_id: str
    workspace_id: str
    name: str = Field(..., min_length=1)
    faqs: list[FaqPair] = Field(..., min_length=1)


class KnowledgeSourceResponse(BaseModel):
    id: str
    workspace_id: str
    bot_id: str
    name: str
    source_type: str
    status: str
    chunk_count: int
    indexed_at: str | None
    error_message: str | None
    language: str
    created_at: str

    model_config = {"from_attributes": True}
