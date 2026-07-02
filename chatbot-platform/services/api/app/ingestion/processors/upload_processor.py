from __future__ import annotations
import re

from app.ingestion.processors.base import BaseProcessor, ProcessedDocument


class UploadProcessor(BaseProcessor):
    async def process(self, metadata_json: dict, file_path: str | None = None) -> list[ProcessedDocument]:
        if not file_path:
            return []
        mime_type = (metadata_json or {}).get("mime_type", "")
        name = (metadata_json or {}).get("name", "Uploaded File")

        if "pdf" in mime_type:
            return await self._process_pdf(file_path, name)
        elif mime_type in ("text/plain", "text/csv"):
            return await self._process_text(file_path, name, mime_type)
        elif "wordprocessingml" in mime_type or "docx" in mime_type:
            return await self._process_docx(file_path, name)
        return []

    async def _process_pdf(self, path: str, name: str) -> list[ProcessedDocument]:
        import fitz  # PyMuPDF
        docs = []
        try:
            pdf = fitz.open(path)
            for page_num, page in enumerate(pdf, start=1):
                text = page.get_text()
                if text.strip():
                    normalized = re.sub(r"\s+", " ", text).strip()
                    docs.append(ProcessedDocument(
                        title=f"{name} — Page {page_num}",
                        raw_content=text,
                        normalized_content=normalized,
                        doc_type="pdf",
                        page_number=page_num,
                    ))
            pdf.close()
        except Exception as e:
            raise RuntimeError(f"PDF extraction failed: {e}") from e
        return docs

    async def _process_text(self, path: str, name: str, mime_type: str) -> list[ProcessedDocument]:
        with open(path, "r", encoding="utf-8", errors="replace") as f:
            content = f.read()
        normalized = re.sub(r"\s+", " ", content).strip()
        return [ProcessedDocument(
            title=name,
            raw_content=content,
            normalized_content=normalized,
            doc_type="csv" if "csv" in mime_type else "text",
        )]

    async def _process_docx(self, path: str, name: str) -> list[ProcessedDocument]:
        from docx import Document
        doc = Document(path)
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        content = "\n\n".join(paragraphs)
        normalized = re.sub(r"\s+", " ", content).strip()
        return [ProcessedDocument(
            title=name,
            raw_content=content,
            normalized_content=normalized,
            doc_type="docx",
        )]
