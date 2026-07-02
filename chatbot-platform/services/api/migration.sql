CREATE TABLE alembic_version (
    version_num VARCHAR(32) NOT NULL, 
    CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
);

-- Running upgrade  -> 0001

CREATE TABLE organizations (
    id VARCHAR(36) NOT NULL, 
    name VARCHAR(255) NOT NULL, 
    slug VARCHAR(100) NOT NULL, 
    plan ENUM('free','pro','enterprise') NOT NULL DEFAULT 'free', 
    settings JSON, 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    deleted_at DATETIME, 
    PRIMARY KEY (id), 
    UNIQUE (slug)
);

CREATE INDEX ix_organizations_slug ON organizations (slug);

CREATE INDEX ix_organizations_deleted_at ON organizations (deleted_at);

CREATE TABLE users (
    id VARCHAR(36) NOT NULL, 
    org_id VARCHAR(36) NOT NULL, 
    email VARCHAR(255) NOT NULL, 
    hashed_password VARCHAR(255) NOT NULL, 
    full_name VARCHAR(255) NOT NULL, 
    `role` ENUM('owner','admin','editor','viewer') NOT NULL DEFAULT 'editor', 
    is_active BOOL NOT NULL DEFAULT '1', 
    last_login_at DATETIME, 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    deleted_at DATETIME, 
    PRIMARY KEY (id), 
    FOREIGN KEY(org_id) REFERENCES organizations (id), 
    UNIQUE (email)
);

CREATE INDEX ix_users_org_id ON users (org_id);

CREATE INDEX ix_users_email ON users (email);

CREATE TABLE workspaces (
    id VARCHAR(36) NOT NULL, 
    org_id VARCHAR(36) NOT NULL, 
    name VARCHAR(255) NOT NULL, 
    slug VARCHAR(100) NOT NULL, 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    deleted_at DATETIME, 
    PRIMARY KEY (id), 
    FOREIGN KEY(org_id) REFERENCES organizations (id)
);

CREATE INDEX ix_workspaces_org_id ON workspaces (org_id);

CREATE INDEX ix_workspaces_slug ON workspaces (slug);

CREATE TABLE bots (
    id VARCHAR(36) NOT NULL, 
    workspace_id VARCHAR(36) NOT NULL, 
    org_id VARCHAR(36) NOT NULL, 
    name VARCHAR(255) NOT NULL, 
    public_key VARCHAR(64) NOT NULL, 
    brand_color VARCHAR(7) NOT NULL DEFAULT '#6366f1', 
    welcome_message TEXT NOT NULL DEFAULT 'Hi! How can I help you?', 
    fallback_email VARCHAR(255), 
    fallback_phone VARCHAR(50), 
    fallback_whatsapp VARCHAR(50), 
    model_name VARCHAR(100), 
    system_prompt_override TEXT, 
    is_active BOOL NOT NULL DEFAULT '1', 
    position ENUM('bottom-right','bottom-left') NOT NULL DEFAULT 'bottom-right', 
    theme ENUM('light','dark') NOT NULL DEFAULT 'light', 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    deleted_at DATETIME, 
    PRIMARY KEY (id), 
    FOREIGN KEY(workspace_id) REFERENCES workspaces (id), 
    FOREIGN KEY(org_id) REFERENCES organizations (id), 
    UNIQUE (public_key)
);

CREATE INDEX ix_bots_workspace_id ON bots (workspace_id);

CREATE INDEX ix_bots_public_key ON bots (public_key);

CREATE TABLE domains (
    id VARCHAR(36) NOT NULL, 
    bot_id VARCHAR(36) NOT NULL, 
    workspace_id VARCHAR(36) NOT NULL, 
    domain VARCHAR(255) NOT NULL, 
    is_active BOOL NOT NULL DEFAULT '1', 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    PRIMARY KEY (id), 
    CONSTRAINT uq_bot_domain UNIQUE (bot_id, domain), 
    FOREIGN KEY(bot_id) REFERENCES bots (id)
);

CREATE INDEX ix_domains_bot_id ON domains (bot_id);

CREATE INDEX ix_domains_workspace_id ON domains (workspace_id);

CREATE TABLE knowledge_sources (
    id VARCHAR(36) NOT NULL, 
    workspace_id VARCHAR(36) NOT NULL, 
    bot_id VARCHAR(36) NOT NULL, 
    name VARCHAR(255) NOT NULL, 
    source_type ENUM('text','faq','upload','crawl') NOT NULL, 
    status ENUM('pending','indexing','indexed','failed','disabled') NOT NULL DEFAULT 'pending', 
    content_url VARCHAR(2048), 
    file_path VARCHAR(1024), 
    file_mime_type VARCHAR(100), 
    file_size_bytes INTEGER, 
    language VARCHAR(10) NOT NULL DEFAULT 'en', 
    metadata_json JSON, 
    indexed_at DATETIME, 
    chunk_count INTEGER NOT NULL DEFAULT '0', 
    error_message TEXT, 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    deleted_at DATETIME, 
    PRIMARY KEY (id), 
    FOREIGN KEY(workspace_id) REFERENCES workspaces (id), 
    FOREIGN KEY(bot_id) REFERENCES bots (id)
);

CREATE INDEX ix_knowledge_sources_workspace_id ON knowledge_sources (workspace_id);

CREATE INDEX ix_knowledge_sources_bot_id ON knowledge_sources (bot_id);

CREATE TABLE source_documents (
    id VARCHAR(36) NOT NULL, 
    source_id VARCHAR(36) NOT NULL, 
    workspace_id VARCHAR(36) NOT NULL, 
    title VARCHAR(500) NOT NULL DEFAULT '', 
    raw_content TEXT(4294967295) NOT NULL, 
    normalized_content TEXT(4294967295) NOT NULL, 
    content_hash VARCHAR(64) NOT NULL, 
    doc_type VARCHAR(50) NOT NULL DEFAULT 'text', 
    source_url VARCHAR(2048), 
    page_number INTEGER, 
    processing_status ENUM('pending','processed','failed') NOT NULL DEFAULT 'pending', 
    version INTEGER NOT NULL DEFAULT '1', 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    PRIMARY KEY (id), 
    FOREIGN KEY(source_id) REFERENCES knowledge_sources (id)
);

CREATE INDEX ix_source_documents_source_id ON source_documents (source_id);

CREATE INDEX ix_source_documents_workspace_id ON source_documents (workspace_id);

CREATE INDEX ix_source_documents_content_hash ON source_documents (content_hash);

CREATE TABLE document_chunks (
    id VARCHAR(36) NOT NULL, 
    document_id VARCHAR(36) NOT NULL, 
    source_id VARCHAR(36) NOT NULL, 
    workspace_id VARCHAR(36) NOT NULL, 
    bot_id VARCHAR(36) NOT NULL, 
    chunk_index INTEGER NOT NULL, 
    content TEXT NOT NULL, 
    content_hash VARCHAR(64) NOT NULL, 
    token_count INTEGER NOT NULL DEFAULT '0', 
    char_count INTEGER NOT NULL DEFAULT '0', 
    embedding_id VARCHAR(255), 
    is_active BOOL NOT NULL DEFAULT '1', 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    PRIMARY KEY (id), 
    FOREIGN KEY(document_id) REFERENCES source_documents (id), 
    FOREIGN KEY(source_id) REFERENCES knowledge_sources (id), 
    FOREIGN KEY(bot_id) REFERENCES bots (id)
);

CREATE INDEX ix_document_chunks_document_id ON document_chunks (document_id);

CREATE INDEX ix_document_chunks_source_id ON document_chunks (source_id);

CREATE INDEX ix_document_chunks_workspace_id ON document_chunks (workspace_id);

CREATE INDEX ix_document_chunks_bot_id ON document_chunks (bot_id);

CREATE INDEX ix_document_chunks_is_active ON document_chunks (is_active);

CREATE INDEX ix_chunk_retrieval ON document_chunks (workspace_id, bot_id, is_active);

CREATE TABLE embeddings_metadata (
    id VARCHAR(36) NOT NULL, 
    chunk_id VARCHAR(36) NOT NULL, 
    workspace_id VARCHAR(36) NOT NULL, 
    embedding_provider VARCHAR(50) NOT NULL, 
    embedding_model VARCHAR(100) NOT NULL, 
    vector_store_id VARCHAR(255) NOT NULL, 
    vector_doc_id VARCHAR(255) NOT NULL, 
    dimensions INTEGER NOT NULL, 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    PRIMARY KEY (id), 
    UNIQUE (chunk_id), 
    FOREIGN KEY(chunk_id) REFERENCES document_chunks (id)
);

CREATE INDEX ix_embeddings_metadata_workspace_id ON embeddings_metadata (workspace_id);

CREATE TABLE conversations (
    id VARCHAR(36) NOT NULL, 
    bot_id VARCHAR(36) NOT NULL, 
    workspace_id VARCHAR(36) NOT NULL, 
    session_id VARCHAR(255) NOT NULL, 
    visitor_ip VARCHAR(45), 
    visitor_domain VARCHAR(255), 
    status ENUM('active','resolved','lead','unresolved') NOT NULL DEFAULT 'active', 
    message_count INTEGER NOT NULL DEFAULT '0', 
    started_at DATETIME NOT NULL, 
    last_message_at DATETIME, 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    deleted_at DATETIME, 
    PRIMARY KEY (id), 
    FOREIGN KEY(bot_id) REFERENCES bots (id)
);

CREATE INDEX ix_conversations_bot_id ON conversations (bot_id);

CREATE INDEX ix_conversations_workspace_id ON conversations (workspace_id);

CREATE INDEX ix_conversations_session_id ON conversations (session_id);

CREATE TABLE conversation_messages (
    id VARCHAR(36) NOT NULL, 
    conversation_id VARCHAR(36) NOT NULL, 
    workspace_id VARCHAR(36) NOT NULL, 
    `role` ENUM('user','assistant') NOT NULL, 
    content TEXT(4294967295) NOT NULL, 
    retrieved_chunk_ids JSON, 
    retrieval_score_json JSON, 
    model_used VARCHAR(100), 
    input_tokens INTEGER, 
    output_tokens INTEGER, 
    latency_ms INTEGER, 
    was_grounded BOOL NOT NULL DEFAULT '0', 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    PRIMARY KEY (id), 
    FOREIGN KEY(conversation_id) REFERENCES conversations (id)
);

CREATE INDEX ix_conversation_messages_conversation_id ON conversation_messages (conversation_id);

CREATE INDEX ix_conversation_messages_workspace_id ON conversation_messages (workspace_id);

CREATE TABLE leads (
    id VARCHAR(36) NOT NULL, 
    workspace_id VARCHAR(36) NOT NULL, 
    bot_id VARCHAR(36) NOT NULL, 
    conversation_id VARCHAR(36), 
    name VARCHAR(255) NOT NULL, 
    email VARCHAR(255), 
    phone VARCHAR(50), 
    message TEXT, 
    page_url VARCHAR(2048), 
    status ENUM('new','contacted','closed') NOT NULL DEFAULT 'new', 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    PRIMARY KEY (id), 
    FOREIGN KEY(bot_id) REFERENCES bots (id), 
    FOREIGN KEY(conversation_id) REFERENCES conversations (id)
);

CREATE INDEX ix_leads_workspace_id ON leads (workspace_id);

CREATE INDEX ix_leads_bot_id ON leads (bot_id);

CREATE TABLE unresolved_queries (
    id VARCHAR(36) NOT NULL, 
    workspace_id VARCHAR(36) NOT NULL, 
    bot_id VARCHAR(36) NOT NULL, 
    conversation_id VARCHAR(36), 
    query_text TEXT NOT NULL, 
    retrieval_attempt_json JSON, 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    PRIMARY KEY (id), 
    FOREIGN KEY(bot_id) REFERENCES bots (id), 
    FOREIGN KEY(conversation_id) REFERENCES conversations (id)
);

CREATE INDEX ix_unresolved_queries_workspace_id ON unresolved_queries (workspace_id);

CREATE INDEX ix_unresolved_queries_bot_id ON unresolved_queries (bot_id);

CREATE TABLE ingestion_jobs (
    id VARCHAR(36) NOT NULL, 
    workspace_id VARCHAR(36) NOT NULL, 
    source_id VARCHAR(36) NOT NULL, 
    job_type ENUM('ingest','reindex','delete') NOT NULL, 
    status ENUM('queued','running','done','failed') NOT NULL DEFAULT 'queued', 
    started_at DATETIME, 
    completed_at DATETIME, 
    error_message TEXT, 
    documents_processed INTEGER NOT NULL DEFAULT '0', 
    chunks_created INTEGER NOT NULL DEFAULT '0', 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    PRIMARY KEY (id), 
    FOREIGN KEY(source_id) REFERENCES knowledge_sources (id)
);

CREATE INDEX ix_ingestion_jobs_workspace_id ON ingestion_jobs (workspace_id);

CREATE INDEX ix_ingestion_jobs_source_id ON ingestion_jobs (source_id);

CREATE TABLE api_keys (
    id VARCHAR(36) NOT NULL, 
    user_id VARCHAR(36) NOT NULL, 
    org_id VARCHAR(36) NOT NULL, 
    name VARCHAR(255) NOT NULL, 
    key_prefix VARCHAR(8) NOT NULL, 
    hashed_key VARCHAR(64) NOT NULL, 
    last_used_at DATETIME, 
    expires_at DATETIME, 
    is_active BOOL NOT NULL DEFAULT '1', 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    PRIMARY KEY (id), 
    FOREIGN KEY(user_id) REFERENCES users (id), 
    FOREIGN KEY(org_id) REFERENCES organizations (id), 
    UNIQUE (hashed_key)
);

CREATE INDEX ix_api_keys_user_id ON api_keys (user_id);

CREATE INDEX ix_api_keys_org_id ON api_keys (org_id);

CREATE TABLE audit_logs (
    id VARCHAR(36) NOT NULL, 
    org_id VARCHAR(36) NOT NULL, 
    workspace_id VARCHAR(36), 
    user_id VARCHAR(36), 
    action VARCHAR(100) NOT NULL, 
    resource_type VARCHAR(50) NOT NULL, 
    resource_id VARCHAR(36) NOT NULL, 
    old_value_json JSON, 
    new_value_json JSON, 
    ip_address VARCHAR(45), 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    PRIMARY KEY (id), 
    FOREIGN KEY(org_id) REFERENCES organizations (id)
);

CREATE INDEX ix_audit_logs_org_id ON audit_logs (org_id);

CREATE INDEX ix_audit_logs_workspace_id ON audit_logs (workspace_id);

CREATE INDEX ix_audit_logs_action ON audit_logs (action);

CREATE TABLE usage_events (
    id VARCHAR(36) NOT NULL, 
    workspace_id VARCHAR(36) NOT NULL, 
    bot_id VARCHAR(36) NOT NULL, 
    event_type ENUM('chat_message','ingestion','retrieval','lead_captured') NOT NULL, 
    tokens_input INTEGER NOT NULL DEFAULT '0', 
    tokens_output INTEGER NOT NULL DEFAULT '0', 
    latency_ms INTEGER NOT NULL DEFAULT '0', 
    model_used VARCHAR(100) NOT NULL DEFAULT '', 
    created_at DATETIME NOT NULL DEFAULT now(), 
    updated_at DATETIME NOT NULL DEFAULT now(), 
    PRIMARY KEY (id), 
    FOREIGN KEY(bot_id) REFERENCES bots (id)
);

CREATE INDEX ix_usage_events_workspace_id ON usage_events (workspace_id);

CREATE INDEX ix_usage_events_bot_id ON usage_events (bot_id);

INSERT INTO alembic_version (version_num) VALUES ('0001');

