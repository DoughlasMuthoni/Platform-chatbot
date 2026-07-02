from __future__ import annotations
from typing import Optional
from sqlalchemy import ForeignKey, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base, TimestampMixin, generate_uuid


class AuditLog(Base, TimestampMixin):
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    org_id: Mapped[str] = mapped_column(String(36), ForeignKey("organizations.id"), nullable=False, index=True)
    workspace_id: Mapped[Optional[str ]] = mapped_column(String(36), nullable=True, index=True)
    user_id: Mapped[Optional[str ]] = mapped_column(String(36), nullable=True)
    action: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    resource_type: Mapped[str] = mapped_column(String(50), nullable=False)
    resource_id: Mapped[str] = mapped_column(String(36), nullable=False)
    old_value_json: Mapped[Optional[dict ]] = mapped_column(JSON, nullable=True)
    new_value_json: Mapped[Optional[dict ]] = mapped_column(JSON, nullable=True)
    ip_address: Mapped[Optional[str ]] = mapped_column(String(45), nullable=True)
