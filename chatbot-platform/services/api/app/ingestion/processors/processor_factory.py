from app.ingestion.processors.base import BaseProcessor
from app.ingestion.processors.faq_processor import FaqProcessor
from app.ingestion.processors.text_processor import TextProcessor
from app.ingestion.processors.upload_processor import UploadProcessor


def get_processor(source_type: str) -> BaseProcessor:
    if source_type == "text":
        return TextProcessor()
    elif source_type == "faq":
        return FaqProcessor()
    elif source_type == "upload":
        return UploadProcessor()
    else:
        raise ValueError(f"No processor for source type: {source_type}")
