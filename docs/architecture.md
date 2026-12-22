# Architecture and integration

## Flow

User question → deterministic parser (public or local) OR optional one-call LLM planner (local) → validated analysis plan → fixed query compiler → SQLite SELECT (local) / independently reconciled browser aggregate (public) → deterministic metric layer → evidence-linked findings, review actions and exports.

The management brief orchestrates five specific calls using one typed plan. Pipeline coverage uses two queries: open opportunities and a full-year bookings plan / actual gap.

### Local service
- Node.js 24 and built-in `node:sqlite`; no npm dependency.
- `GET /api/status` reports local SQL readiness and whether optional LLM mode is enabled.
- `POST /api/ask` accepts JSON with only `question` (1–500 chars), optional `previous` validated plan, `mode` (`rules` or `llm`), `language` (`auto`, `en`, `fr`) and `consent` boolean. Returns report or clarification.
- Actual SQLite creates deterministic fixture, enables foreign keys, populates tables, then sets `PRAGMA query_only=ON`. No source updates, arbitrary SQL, or user-provided file/path.
- Server binds only to 127.0.0.1, checks loopback Host, rejects foreign Origin, limits JSON body, serves only allowlisted files and sends no-store/security headers. Not an authentication or production isolation boundary.

```bash
node src/server.cjs
curl -X POST http://127.0.0.1:8770/api/ask \
  -H 'Content-Type: application/json' \
  -d '{"question":"Show December pipeline coverage by stage","mode":"rules"}'
```

### Optional OpenAI integration

Activate by setting environment variables `ENABLE_LLM=1`, `OPENAI_MODEL` (a model with Responses function calling support) and securely setting `OPENAI_API_KEY`. Use the local UI, where the LLM planner is exposed only if configured. Each question requires an unchecked-by-default consent control; consent is reset after submission. The request transmits the question, typed previous plan, language and fixed tool catalogue only. It uses OpenAI Responses API `POST /v1/responses`, `store:false`, strict JSON function schema, required one-tool call, parallel calls disabled, 30-second timeout and bounded output tokens.

A model can propose `run_analysis` or `need_clarification`. The application validates the plan, rejects contradictions with recognised scopes and unsupported requests, and executes only server-compiled parameterised SELECTs. This is one bounded tool-selection call; the tool result is returned directly by the application rather than sent back to the model for free-form generation. Numeric answers and recommendations use the deterministic semantic layer. The model cannot access credentials, issue SQL or alter the dataset. The client must never supply key/model/SQL. The external API may charge usage; no live request is made in tests. Mock tests confirm the request shape, plan validation, consent gate and actual query execution after a simulated model response. Real provider/model behaviour still requires testing using an authorised key.

Official reference (consulted 22 Dec 2026): [OpenAI Function calling](https://developers.openai.com/api/docs/guides/function-calling), which explains function schema, tool requests and execution by the application.

## Extension path (not implemented)

A real CRM or ERP integration needs source mapping, data contracts and validation, role-based data access, secret management, access-controlled analytics views, data lineage, query quotas/timeouts, auditing, change management and human review. Begin read-only with approved aggregates; never give a model unrestricted SQL over production. Verify LLM provider data-processing arrangements and costs before transmission. Add actual forecast quality evaluation and business-approved metric definitions before using results operationally. The current portfolio contains synthetic data only and has no external CRM or ERP connectivity.
