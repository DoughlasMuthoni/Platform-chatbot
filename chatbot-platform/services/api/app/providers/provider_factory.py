from functools import lru_cache

from app.core.config import get_settings
from app.providers.embedding_provider import EmbeddingProvider


@lru_cache
def get_embedding_provider() -> EmbeddingProvider:
    settings = get_settings()
    if settings.EMBEDDING_PROVIDER == "local":
        from app.providers.sentence_transformer_provider import SentenceTransformerProvider
        return SentenceTransformerProvider()
    from app.providers.anthropic_embedding_provider import AnthropicEmbeddingProvider
    return AnthropicEmbeddingProvider()
