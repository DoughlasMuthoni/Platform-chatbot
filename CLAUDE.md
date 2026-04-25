

# CLAUDE.md

## Project

Build a **custom embeddable website chatbot platform** that can be installed on any website and answer questions **strictly from approved content sources** provided by the site owner.

This project will be developed with **Claude Code** as the implementation agent and will use **Anthropic APIs** for LLM generation.

The chatbot must support:
- embedding on websites via a lightweight script or iframe
- ingestion of approved content
- retrieval-augmented answers grounded in that content
- source citations/snippets in responses
- streaming replies
- multi-tenant support from day one
- an admin panel for bot setup, content management, and analytics
- human handoff / fallback capture when confidence is low

---

## Strategic Technical Choice

### Preferred backend
Use **Python** for the AI and retrieval backend.

### Why Python
Use Python because this product is AI-first and needs:
- content ingestion pipelines
- chunking and document processing
- vector search / retrieval
- streaming chat responses
- evaluation scripts
- easier SDK integration with Anthropic
- easier future expansion into OCR, PDF processing, ranking, moderation, and analytics

### Frontend
Use **React** for:
- admin dashboard
- embeddable widget UI
- site installer/demo page

### Styling
Use **Bootstrap 5** with light custom CSS.
Keep UI clean, modern, responsive, and production-oriented.

### Database
Use **MySQL** in both development and production.
Do not use SQLite except for throwaway local experiments.

### Architecture summary
- **Frontend:** React + Bootstrap
- **Backend API:** Python + FastAPI
- **LLM provider:** Anthropic API
- **Database:** MySQL
- **Vector store:** start with PostgreSQL/pgvector only if absolutely necessary is not allowed; for this project prefer a dedicated retrieval layer compatible with MySQL metadata. Use a vector store abstraction so implementation can be swapped later.
- **Queue/background jobs:** optional lightweight queue abstraction; keep interface ready for Redis/Celery/RQ later
- **Deployment target:** Linux VPS or cloud VM with Nginx reverse proxy

If there is any conflict between PHP and Python, **prefer Python for backend business logic and AI orchestration**.
PHP may only be used later if we deliberately expose this system inside an existing PHP website.

---

## Product Goal

Create a SaaS-like chatbot platform with these capabilities:

1. **Create a bot/workspace**
   - bot name
   - brand color
   - welcome message
   - domain allowlist
   - fallback contact details
   - model settings

2. **Ingest knowledge**
   - pasted text
   - FAQs
   - uploaded PDFs
   - uploaded DOCX/TXT/CSV where supported
   - sitemap / website crawler for approved pages only
   - manual Q&A pairs

3. **Answer only from approved knowledge**
   - every answer should be grounded in stored content
   - do not hallucinate beyond retrieved knowledge
   - if content is missing, clearly say so
   - optionally offer to take lead/contact details

4. **Embeddable widget**
   - one-line install script
   - configurable position and theme
   - launcher bubble
   - conversation panel
   - mobile friendly

5. **Admin panel**
   - content upload and sync
   - source status
   - chat logs
   - unanswered questions
   - analytics dashboard
   - lead capture view

6. **Multi-tenant architecture**
   - each tenant isolated by workspace/site/bot id
   - no cross-tenant retrieval leakage

---

## Core Product Principles

1. **Grounded answers first**
   The bot must answer from retrieved content, not from general model memory.

2. **No fake certainty**
   If the answer is not in the data, say so.

3. **Fast perceived UX**
   Stream responses token-by-token.

4. **Simple install**
   Website owners should be able to embed the bot with minimal code.

5. **Maintainable system**
   Keep the codebase modular and testable.

6. **Multi-tenant by design**
   No assumptions that there is only one website or one knowledge base.

7. **Security first**
   Domain restrictions, API auth, tenant isolation, rate limiting, audit logs.

---

## Non-Negotiable Build Rules

- Always design features for **production-readiness**, not demo-only shortcuts.
- Keep business logic out of React components.
- Keep LLM prompt construction centralized.
- Keep retrieval logic separate from API route handlers.
- Keep provider integrations abstracted.
- All secrets must come from environment variables.
- Never hardcode API keys, database credentials, or domains.
- Prefer explicit types and validation.
- Add logging around every ingestion and chat flow.
- Build with migration support from the beginning.
- Every tenant query must be filtered by tenant/workspace id.
- Every source document must be versioned or re-indexable.
- Do not ship features without basic tests.

---

## Recommended Monorepo Structure

```text
chatbot-platform/
  CLAUDE.md
  README.md
  .env.example

  apps/
    admin-web/
      src/
      public/
      package.json

    embed-widget/
      src/
      public/
      package.json

    demo-site/
      src/
      public/
      package.json

  services/
    api/
      app/
        main.py
        core/
        api/
        models/
        schemas/
        services/
        repositories/
        prompts/
        retrieval/
        ingestion/
        providers/
        middleware/
        utils/
        workers/
      tests/
      requirements.txt
      alembic/

  packages/
    shared-types/
    shared-ui/
    embed-sdk/

  infra/
    nginx/
    systemd/
    docker/
    scripts/

  docs/
    architecture/
    api/
    runbooks/
```

If a simpler repo is needed for phase 1, keep the same separation logically even if physically reduced.

---

## Backend Stack Requirements

Use:
- **Python 3.11+**
- **FastAPI** for HTTP API
- **SQLAlchemy** ORM
- **Alembic** for migrations
- **Pydantic** for request/response validation
- **httpx** for HTTP clients
- **Anthropic Python SDK** for LLM calls

Optional but encouraged:
- background workers for ingestion jobs
- Redis later for caching/queues/rate limiting if needed
- structured logging

Do not build the backend as a monolithic script.

---

## Frontend Stack Requirements

Use:
- **React**
- **Bootstrap 5**
- light custom CSS
- clean component separation

### Admin frontend modules
- authentication pages
- dashboard
- bot settings
- data sources manager
- content viewer
- conversations/logs
- analytics
- leads/handoff inbox

### Widget frontend modules
- launcher bubble
- chat window
- welcome state
- messages list
- typing/streaming state
- citations/source cards
- lead capture form
- minimize/maximize state

The embed widget must be lightweight and safe to inject into third-party sites.

---

## Database Design Expectations

Use MySQL for operational data.
At minimum, plan tables for:

- users
- organizations
- workspaces
- bots
- domains
- knowledge_sources
- source_documents
- document_chunks
- embeddings_metadata
- conversations
- conversation_messages
- leads
- unresolved_queries
- ingestion_jobs
- api_keys
- audit_logs
- usage_events

Important:
- keep tenant ids on every relevant table
- index frequently queried columns
- use soft delete where helpful
- separate raw document records from chunk records

Do not store embeddings inside random JSON blobs without a clear retrieval strategy.

---

## Retrieval / Knowledge Architecture

Implement a proper **RAG pipeline**.

### Minimum ingestion flow
1. create source record
2. fetch/read content
3. normalize text
4. chunk content using deterministic chunking rules
5. generate/store embeddings through the chosen embedding provider abstraction
6. store chunk metadata
7. mark source version as indexed

### Minimum retrieval flow
1. identify tenant/workspace/bot
2. validate request domain and token
3. rewrite/normalize query if needed
4. retrieve top relevant chunks for that tenant only
5. optionally rerank results
6. build grounded prompt
7. ask Anthropic for final answer
8. return answer with citations/snippets
9. store conversation and retrieval metadata

### Retrieval constraints
- never retrieve across tenants
- retrieved chunks must include source title, url/file name, and chunk id
- support content freshness / reindexing
- support deleting a source and removing its retrieval eligibility

### Answer behavior
The assistant should:
- answer directly from the retrieved content
- cite the most relevant sources when available
- clearly say when knowledge is insufficient
- avoid making up policies, prices, or claims not present in data

---

## Anthropic Integration Rules

Use Anthropic as the generation layer.

### Model strategy
Keep model names configurable via environment variables and admin settings.
Do not hardcode deprecated model ids.

Suggested default approach:
- use a **cost-balanced main model** for standard chat
- reserve a **higher-reasoning model** for evals, prompt experiments, or difficult admin workflows
- optionally support a **faster/lower-cost model** for rewrite tasks, classification, or metadata extraction

### API usage requirements
- support streaming responses
- centralize Anthropic client logic in one provider layer
- centralize request building in one service
- keep system prompts versioned
- keep retrieval context injection explicit and inspectable
- support prompt caching where useful for repeated system and knowledge prefixes

### Safety behavior
- if retrieval fails or is empty, do not fabricate answers
- if user asks out-of-scope questions, redirect to known content or fallback action
- strip secrets and internal metadata from model-visible context

---

## Prompting Requirements

Prompting must be structured and deterministic.

### System prompt goals
The runtime system prompt should instruct the assistant to:
- act as a website support and knowledge assistant for the specific tenant
- answer only from the provided knowledge/context
- prefer concise, accurate answers
- cite source titles/snippets when available
- admit when information is unavailable
- ask brief follow-up questions only when necessary
- capture a lead when the request is commercial and unresolved

### Prompt assembly pattern
Use this order:
1. system instructions
2. tenant/bot behavior settings
3. retrieved context blocks
4. short conversation summary if needed
5. recent messages
6. user message

Keep prompt builders in dedicated files, not inline in route handlers.

---

## Website Embedding Requirements

We need an install flow like:

```html
<script src="https://your-domain.com/widget.js" data-bot="BOT_PUBLIC_KEY"></script>
```

Or an iframe fallback if needed.

### Widget requirements
- embeddable on standard HTML, PHP, WordPress, React, and Laravel sites
- support bottom-right and bottom-left positions
- support color theme configuration
- responsive on mobile
- isolate styles to avoid site CSS conflicts
- lazy load where possible
- support anonymous session id
- persist conversation locally for current visitor session

### Security for embed
- validate allowed domains
- use signed/public bot tokens safely
- rate limit anonymous usage
- prevent raw admin credentials from ever reaching the browser

---

## Admin Panel Requirements

The admin panel should allow a non-technical user to:

### Bot setup
- create/edit bot
- set name, icon, color, welcome text
- set fallback email/phone/WhatsApp
- set domain allowlist

### Knowledge management
- add text manually
- add FAQ pairs
- upload files
- connect a sitemap / crawl allowed pages
- re-sync content
- re-index content
- enable/disable sources

### Chat monitoring
- view conversations
- filter unanswered questions
- inspect retrieved sources used for a response
- mark conversations as leads
- export lead/contact records

### Analytics
- total conversations
- total messages
- unanswered questions
- leads captured
- top questions
- source coverage gaps

---

## Suggested API Surface

Minimum endpoints:

### Public/chat endpoints
- `POST /api/v1/widget/session`
- `POST /api/v1/widget/chat`
- `GET /api/v1/widget/config/{public_key}`
- `POST /api/v1/widget/lead`

### Admin/auth endpoints
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`

### Bot management
- `GET /api/v1/bots`
- `POST /api/v1/bots`
- `GET /api/v1/bots/{id}`
- `PUT /api/v1/bots/{id}`

### Knowledge sources
- `GET /api/v1/sources`
- `POST /api/v1/sources/text`
- `POST /api/v1/sources/faq`
- `POST /api/v1/sources/upload`
- `POST /api/v1/sources/crawl`
- `POST /api/v1/sources/{id}/reindex`
- `POST /api/v1/sources/{id}/toggle`

### Conversations and analytics
- `GET /api/v1/conversations`
- `GET /api/v1/conversations/{id}`
- `GET /api/v1/analytics/overview`
- `GET /api/v1/leads`

Keep all endpoints versioned.

---

## Content Ingestion Expectations

### Supported phase 1 source types
- pasted text
- FAQ pairs
- page crawler for same-site content only
- PDF upload
- plain text upload

### Crawler rules
- honor allowed domains only
- avoid crawling admin/private/auth pages
- avoid infinite loops and duplicate URLs
- normalize whitespace and boilerplate
- preserve canonical source URL metadata

### PDF/file handling
- extract text cleanly
- store raw file metadata
- allow reprocessing if parser improves
- flag extraction failures visibly in admin

---

## Confidence, Fallback, and Lead Capture

When confidence is low or retrieved evidence is weak:
- do not bluff
- say the answer was not found in the available content
- ask whether the visitor wants to leave contact details
- store the unresolved query for admin review

Lead form minimum fields:
- name
- phone/email
- message
- page URL
- bot/workspace id

---

## Authentication and Authorization

### Admin side
- secure login
- hashed passwords
- JWT or secure session strategy
- role-based access at minimum: owner, admin, editor, viewer

### Widget side
- no admin auth in browser
- public bot key only
- domain checks on every request
- anti-abuse rate limiting

---

## Security Requirements

- validate and sanitize uploads
- validate mime types and size limits
- protect file storage paths
- add CORS rules intentionally, not broadly
- use CSRF protection where relevant
- rate limit chat and ingestion endpoints
- log suspicious traffic patterns
- ensure tenant isolation in retrieval and analytics queries
- redact secrets from logs

---

## Observability Requirements

Implement:
- structured application logs
- request ids / trace ids
- error logging with context
- ingestion job logs
- chat latency metrics
- retrieval hit/miss metrics
- token usage tracking
- model/provider error tracking

We should always be able to answer:
- what source was used
- which chunks were retrieved
- which model handled the request
- how long it took
- whether the answer failed due to no data, retrieval failure, or provider failure

---

## Testing Requirements

Add tests for:
- auth flows
- bot creation/update
- source ingestion
- chunking logic
- retrieval filtering by tenant
- chat endpoint behavior
- empty-context fallback behavior
- domain allowlist checks
- lead capture

At minimum include:
- unit tests for services
- integration tests for key API flows

---

## Code Quality Rules for Claude Code

When implementing, Claude Code must:
- first inspect the current structure before adding files
- keep functions focused and small
- avoid duplicate utility logic
- create shared service layers for Anthropic, retrieval, and ingestion
- write migrations for schema changes
- update `.env.example` when new env vars are introduced
- update README when architecture or commands change
- prefer explicit error handling over silent failure
- add TODOs only when paired with a concrete reason
- not introduce unnecessary frameworks

When uncertain, choose the simpler design that preserves future extensibility.

---

## Environment Variables

At minimum support:

```env
APP_ENV=development
APP_URL=http://localhost:8000
ADMIN_WEB_URL=http://localhost:3000
WIDGET_WEB_URL=http://localhost:3001

MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_DATABASE=chatbot_platform
MYSQL_USER=root
MYSQL_PASSWORD=

ANTHROPIC_API_KEY=
ANTHROPIC_MODEL_MAIN=
ANTHROPIC_MODEL_ADVANCED=
ANTHROPIC_MODEL_FAST=

JWT_SECRET=
SESSION_SECRET=

UPLOAD_DIR=
MAX_UPLOAD_MB=20

RATE_LIMIT_PER_MINUTE=30
ALLOWED_CORS_ORIGINS=http://localhost:3000,http://localhost:3001

VECTOR_BACKEND=
REDIS_URL=
```

Do not assume all optional env vars are present.

---

## Development Commands Expectation

Provide scripts/commands for:
- install backend deps
- install frontend deps
- run API locally
- run admin UI locally
- run widget locally
- run migrations
- seed demo data
- run tests
- build production assets

Document them clearly in README.

---

## Phase Plan

### Phase 1 - MVP
Build:
- auth
- bot/workspace management
- manual text + FAQ ingestion
- PDF/text upload ingestion
- chunking + retrieval
- Anthropic chat with streaming
- embeddable widget
- domain allowlist
- admin conversations view
- unresolved query capture

### Phase 2
Add:
- sitemap crawl ingestion
- source citations UI
- analytics dashboard
- lead export
- content re-sync/re-index controls
- prompt/version testing tools

### Phase 3
Add:
- richer analytics
- human handoff integrations
- multilingual controls
- agent routing by intent
- CRM/webhook integrations
- per-page contextual behavior

---

## Multilingual Direction

Design the system so multilingual support can be added cleanly.

At minimum:
- store source language metadata
- support answering in the user’s language when the source supports it
- keep UI strings centralised

Do not hardcode English-only assumptions into core logic.

---

## Business-Oriented UX Direction

This product is not just a chatbot. It should help websites:
- answer customer questions
- reduce support load
- capture leads
- show source-backed trust
- reveal knowledge gaps in content

Where appropriate, design the admin panel and reporting with this business value in mind.

---

## Deliverables Claude Code Should Aim For

1. production-ready backend skeleton
2. admin dashboard
3. embeddable widget
4. ingestion pipeline
5. grounded chat pipeline using Anthropic
6. MySQL schema + migrations
7. demo site showing embed installation
8. README with setup and deployment instructions
9. `.env.example`
10. basic tests

---

## Preferred Execution Style for Claude Code

When asked to implement features:
1. inspect current repo
2. propose minimal architecture changes if needed
3. implement backend first when feature touches retrieval or AI
4. then connect frontend
5. run/update tests
6. summarize changed files and next steps

Do not wander into unrelated refactors.
Do not replace the chosen stack unless explicitly instructed.

---

## Final Instruction

This project should be built as a **serious multi-tenant embeddable AI chatbot platform**, not as a toy chatbot demo.

Optimize for:
- grounded answers
- clean architecture
- simple embedding
- maintainability
- tenant isolation
- business usability
- future scaling

When making tradeoffs, prefer long-term maintainability and correctness over flashy shortcuts.
