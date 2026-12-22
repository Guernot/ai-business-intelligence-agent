# Metric catalogue and reconciliation

## Snapshot and dimensions

This standalone synthetic model contains 192 financial month/region/product records, 704 booking ledger rows, 64 accounts and 288 open CRM opportunity records. Regions: France, Benelux, DACH, Nordics. Products: Market Insights, Data Platform, Advisory, Consumer Analytics. Source tables: `finance`, `booking`, `opportunity`, `account`. Every currency field is integer EUR cents. There are no employer/customer records. The generator uses an explicit seed.

January–November 2026 is closed; December has submitted forecast, not actuals. YTD, Q1/Q2/Q3, Q4-to-date (Oct–Nov), September, October and November are valid historical scopes. FY is a full-year forecast. Pipeline and risk use the snapshot date 30 Nov 2026; they do not change historically with YTD or quarter filters. A management brief deliberately combines a selected closed period with FY forecast and the November pipeline snapshot, separately labelled.

## Eight typed intents

| Intent | Scope | Group | Result and calculation |
| --- | --- | --- | --- |
| scorecard | closed period | total, region, product | Revenue, comparable PY, operating plan, bookings, COGS, opex, operating profit |
| variance | closed period | region, product | Actual minus plan; revenue and profit bridge |
| trend | closed period | month | Actual, plan and PY monthly aggregates |
| forecast | FY | total, region, product | YTD actual + December forecast; annual plan comparison |
| pipeline | snapshot | stage, region, product | Open gross and weighted amounts, December eligibility, residual FY bookings target gap |
| risks | snapshot | detail | Unique open deals meeting any risk rule, sorted by weighted amount |
| customers | closed period | customer | Booking amounts, ranking and concentration, exact ledger reconciliation |
| brief | closed period + explicit FY/snapshot subqueries | total | Five queries: scorecard, variance, annual forecast, pipeline, risk |

All intent/region/product/period/group/language values are validated from finite enums. Arbitrary model SQL and additional fields are rejected. All compiled SQL statements are parameterised SELECTs. The actual local SQLite engine is query-only and uses a strict schema. The browser independently groups generated data; it displays SQL preview, not an execution claim. CI compares the two results over every supported combination of the seven single-query intents (1,575 plans); brief orchestration is tested separately.

## KPI calculations

- Recognised revenue is separate from closed-won bookings. This is an illustrative P&L, not an accounting standard implementation.
- Operating profit = recognised revenue − direct costs − operating expenses. Margin = operating profit / recognised revenue. No EBITDA, tax or cash-flow claim.
- Revenue attainment = actual revenue / operating plan revenue. Growth = (actual − comparable PY) / comparable PY. Divide-by-zero displays not applicable.
- Revenue gap = actual revenue − plan. Profit variance bridge = revenue variance + (plan COGS − actual COGS) + (plan opex − actual opex).
- FY latest estimate = actual Jan–Nov + submitted December forecast. No pipeline is added to this forecast; that would double-count assumptions.
- Each open deal has one stage: Discovery (10%), Qualification (30%), Proposal (60%), Negotiation (85%). Values are illustrative policy, not calibrated prediction. Weighted amount is rounded per deal to whole EUR-cent.
- December eligibility uses close dates from 1 to 31 Dec 2026 inclusive. Past-due and later dates excluded.
- Residual annual bookings gap = max(0, annual bookings plan − YTD booked actual); coverage = December eligible weighted / gap, or not applicable if gap is zero. The pipeline statement is about booked orders, not recognised revenue.
- Deal risk: close date before 30 Nov, last activity before 31 Oct (more than 30 calendar days old), or at least two date slips. Each deal counted once even when flags overlap; gross exposure is not loss probability or financial loss.
- Customer concentration: top five accounts' closed-won booking amount / total scoped booked orders. No recognised revenue by account or customer profitability. Ledger totals reconcile to finance bookings at the month/region/product grain.

## Evidence and recommendations

The report includes stable within-report query IDs (Q1 etc.), mode, typed plan, data cutoff, source table, bound parameters, SQL text, and result rows. Financial amounts are derived from local data in both modes; user sees why a query was selected and can export the evidence. UI formats euros for readability, with precise cents retained in JSON/CSV. Recommendations are deterministic review actions derived from the analysed metric, not autonomous business decisions or causal explanations.

The parser accepts bounded English/French wording and explicit follow-ups (e.g. “And in France?”). It cannot infer arbitrary entities or dates; review the selected scope. The optional model may improve paraphrase recognition, but it is constrained to the same catalogue, and a disagreement with a recognised deterministic plan leads to clarification. No speculative answer is produced for an unsupported metric.
