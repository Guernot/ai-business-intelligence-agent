# AI Business Intelligence Agent

> **Portfolio case study** · [View the full portfolio](https://guernot.github.io/#case-bi) · [BI agent demo](https://guernot.github.io/ai-business-intelligence-agent/)
>
> **Business challenge:** Evidence-first answers to business questions  
> **Demonstration:** Bounded bilingual questions, read-only local SQL and independently reconciled browser analytics.  
> **Synthetic reference:** 8 analysis intents · 1,575 SQL/browser parity cases · 24 tests

**Revenue Operations · FP&A · Natural-language analysis · SQLite · REST API · Optional LLM function calling**

An independent, evidence-first portfolio project by Guernot Exantus. It turns bounded business questions into repeatable analytics, produces deterministic KPI calculations and recommendations, and exposes the query plan, source tables, parameters and result rows behind every conclusion.

**[Open the interactive demonstration](https://guernot.github.io/ai-business-intelligence-agent/)** · [Metric methodology](docs/methodology.md) · [Architecture and local deployment](docs/architecture.md)

> Entirely fictional business data, generated independently. No employer, customer, candidate, salary or confidential business records, credentials or proprietary source data are included. Do not enter confidential information into this portfolio demo.

## What can you ask?

The public demo supports English and French questions from a bounded catalogue and explicit follow-ups. For example:

| Analysis | Example question |
| --- | --- |
| Commercial / financial scorecard | Show revenue vs plan by region YTD |
| Variance driver analysis | Which products drive the revenue variance? |
| Monthly trend | Show monthly revenue trend |
| Annual forecast | What is the full-year forecast? |
| Open pipeline and coverage | Show December pipeline coverage by stage |
| Deal risk | Which opportunities are at risk? |
| Customer bookings concentration | Show top customers by bookings |
| Multi-query management brief | Give me an executive summary for YTD |
| French question / follow-up | Pourquoi le chiffre d’affaires est-il sous le plan en France ? / Et en novembre ? |

See the scope and supported metric definitions in [methodology](docs/methodology.md).

## Three explicitly different execution modes

| Mode | Planner | Execution | External LLM? |
| --- | --- | --- | --- |
| Public GitHub Pages demo | Deterministic language rules, eight analysis intents | In-browser aggregation, with parameterised SQL preview and result evidence | No |
| Local server (default) | Same deterministic planner | **Actual read-only SQLite queries**, fixed parameterised catalogue | No |
| Optional local LLM mode | OpenAI Responses API, strict typed function call (or clarification) | **Actual read-only SQLite queries** selected from the same catalogue | Yes, per-question consent and server-side key/model required |

The static demo does not execute SQLite or make model calls. The browser aggregator is cross-checked against the SQL implementation over **1,575** intent/scope/group combinations. The optional planner makes one bounded model call to select a typed analysis plan; it does not generate SQL, facts, or accounting conclusions. The server executes the tool and renders actual values itself, without sending query results to the model. Live external model execution has not been tested with a real API key; automated tests use a mocked Responses API and real SQLite execution. Unsupported/ambiguous requests require clarification rather than invented results.

## Dataset (snapshot 30 November 2026)

- 192 monthly finance rows (12 months × 4 regions × 4 products); actuals through November; December submitted forecast. Comparable 2025 revenue/booking aggregates.
- 704 closed-won booking ledger lines, reconciled exactly to finance bookings across each month / region / product; 64 fictional accounts.
- 288 open opportunities across Discovery, Qualification, Proposal and Negotiation, with stage probabilities and close dates.
- EUR cents are the internal monetary unit. Bookings are not recognised revenue; illustrative operating profit is recognised revenue less direct costs and operating expenses.

Default synthetic YTD results, all regions/products:
- Recognised revenue **€22.953 million**, vs operating plan **€23.443 million** (97.9%).
- Operating profit **€7.025 million**, margin 30.6%.
- Closed-won bookings **€26.587 million**.
- FY submitted revenue estimate **€25.371 million** (Jan–Nov actuals + December forecast).
- Gross open pipeline **€20.712 million**, weighted **€9.828 million**. December-eligible weighted €3.141 million against residual annual bookings target gap €3.094 million (1.02×). Pipeline is not a guaranteed forecast.

All results are fictional, not observed business outcomes or investment advice.

## Run locally

Requires Node.js 24 (built-in SQLite). No npm packages needed.

```bash
node src/server.cjs
```

Open `http://127.0.0.1:8770/`. The same interface automatically recognises the local SQL backend. Or run the CLI:

```bash
node tools/ask.cjs "Show revenue vs plan by region YTD"
node tools/ask.cjs "Donne-moi une synthèse YTD"
node tools/build-db.cjs output/fictional-warehouse.sqlite
```

The builder refuses to overwrite an existing database. A file created by the builder can be explored by a SQLite client; the server audits a freshly created in-memory database with `PRAGMA query_only=ON`.

### Optional model planner

Provide your own configured API key and supported model in the environment, then launch:

```bash
ENABLE_LLM=1 OPENAI_MODEL=YOUR_TOOL_CALLING_MODEL node src/server.cjs
```

Supply `OPENAI_API_KEY` via your own secure environment/secret manager (never place it in the repository, browser or command history). Choose the LLM planner in the local interface and confirm per-question consent. The provider may charge for model calls; no requests are made by the public demo. Only the question, bounded prior plan and tool definitions are sent, not the underlying database, result rows or keys. The server binds to loopback, rejects cross-origin calls and exposes no write endpoint. This is a local demo, not a production deployment.

## Verify

```bash
node --test tests/agent.test.cjs
```

24 tests include semantic parser, typed plan validation, 1,575 SQL/browser query reconciliations, independent profit bridge and booking ledger checks, snapshot eligibility, multi-query reference integrity, read-only enforcement, mock model-tool protocol, local HTTP API, and consent/host checks.

[GitHub Actions](https://github.com/Guernot/ai-business-intelligence-agent/actions) · [Data schema](sql/schema.sql) · [Shared query engine](web/engine.js)

## Limitations

The rule parser recognises a finite catalogue rather than understanding arbitrary business language. Review the displayed plan for scope; use suggested questions if the parser is uncertain. The optional model planner may misunderstand an otherwise valid request; conflicting known scope is rejected and all plans are shown. Explanations are arithmetic review signals, not established business causes. No external CRM/ERP, production authentication, data upload, email or live reporting is connected. No automatic writeback, RAG over private content, fine-tuned model or native Power BI report is claimed.
