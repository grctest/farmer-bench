# Stage 1 - Orientation

Read the payable wall, holding NAV, debt, cash, rating, borrowing base, covenants and enabling tools, and
check whether both NAV bases are visible every round.

## Metadata

| Item | Value |
| --- | --- |
| `rulesetId` | `realism_v1` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks |
| Seed | None - source-only audit, no run executed |

## Tools in this stage

| Tool / action | Exported schema (key args) | Registration and availability | Handler | Engine mutation | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `get_upcoming_obligations` (`get_obligations`) | `horizon_days` (1-365), `dry_run` | `finance.ts` order 26.5, domain `finance`, phase `*`, `readOnly: true`; no `available`/`prerequisite` | `finance.ts` 1131-1192 | `upcomingObligationItems` (`obligations-night.ts` 66-315) is read-only | None written | Feeds `Observation.cashFlow` through the same item list (`observe-views.ts` 5285) | No postings; payables are informational | `src/farmbench/tools/registry/finance.ts#get_upcoming_obligations` | source-verified |
| `get_nav_breakdown` | `section` (handler only), `cursor`/`offset`/`limit` (25 max) | `observability.ts` order 6.6, domain `observe`, phase `*`, read-only by `get_` prefix | `observability.ts` 1447-1521 | `computeDetailedNav` + `forcedLiquidationBreakdown` (`scoring.ts`) | None | Both basis sections are always present: `holding`, `forced` | Pure NAV fold; no postings | `src/farmbench/tools/registry/observability.ts#getNavBreakdown` | source-verified |
| `get_financial_report` | handler: `days`, `from_day`/`fromDay`, `to_day`/`toDay`, `category`, `monthly`; exported: `from_day`, `to_day` only | `observe.ts` order 6.5, domain `observe`, phase `*` | `observe.ts` 194-306 (`financialReportTool`) | `buildFinancialReport` (`financial-report.ts` 76-148) | None | Adds `environmentalQuality` readout | Reads postings only | `src/farmbench/tools/registry/observe.ts#financialReportTool` | source-verified |
| `get_credit_status` (`get_credit`) | `whatIf`, `rating`, `product`, `amountCents`/`amount`, `downPaymentPct`, `newStorage`, `promotionalRateOffered`, filed-document flags (what-if only) | `finance.ts` order 27, domain `finance`, phase `*` | `finance.ts` 1262-1495 | `creditDecision`, `creditProductAvailable`, `creditRateBps`, `borrowingBaseFromState` | None written | Reports decision, availability reason, lag, next due, standing, line position | No postings | `src/farmbench/tools/registry/finance.ts#get_credit_status` | source-verified |
| `get_lender_status` (`get_lender`) | exported: `cursor`, `limit`, `from_day`, `to_day`, `year_index`, `zone_id`, `dry_run`; handler also has a what-if vocabulary | `finance.ts` order 31, domain `finance`, phase `*` | `finance.ts` 1500-1773 | `covenantInputsFromState`, `covenantResults`, `borrowingBaseFromState`, `operatingLineLimit`, `operatingLineRollover`, `lenderReadoutExtras` | None written | Reports borrowing base, covenants, package, rollover, standing band, pledged collateral, payoff/release ids, enforcement | No postings | `src/farmbench/tools/registry/finance.ts#get_lender_status` | source-verified |
| `get_profit_levers` | exported: `fromDay`, `toDay`, `yearIndex`, `zone_id`, `limit`, `dry_run`; handler reads `focus` | `profit-levers.ts` order 151.5, domain `finance`, phase `*`, `readOnly: true` | `profit-levers.ts` 28-79 | `visibleValidatedProfitOpportunities`, `fullOpportunityReport` | None | Lists treasury-relevant levers (e.g. `risk_crop_policy` -> `enroll_insurance`) | No postings | `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` | source-verified |

Registration is unique for all six names: `TOOL_BY_NAME` in `tools/registry.ts` throws on a duplicate, and a
name-by-name search finds one entry each. None is a placeholder, and none carries an `available(state)` or
`prerequisite` gate, so all six are provider-visible in every interactive phase. (Night remains non-interactive:
`invokeToolCore` refuses mutations there while read-only calls remain callable.)

## Trace

1. **Exposed.** All six names appear exactly once in `TOOL_REGISTRY`, are admitted by `providerVisibleTools`
   (`placeholder !== true`, `agentSafe !== false`) and are exported by `exportToolSchemas`. The one
   schema-vs-handler mismatch in this stage is `get_profit_levers`: its handler reads `focus`
   (`profit-levers.ts` 30) but `readToolArgKeys` drops it from the exported schema because it is neither an
   id-like key nor on `READ_ARG_ALLOWLIST` (`registry.ts` 345-389). The committed schema
   (`docs/reference/tools/finance-15.json`) confirms the exported property set.
2. **Reachable.** No phase lock, capacity, inventory, certification or enabling tool is needed to read. A fresh
   opening can call every one in morning 1.
3. **Executed.** Each handler is a pure projection over state; `get_credit_status` and `get_lender_status`
   evaluate the same engine helpers the mutation paths use (with what-if branches described in Stage 3 and
   Stage 5).
4. **Effective.** `get_nav_breakdown` publishes both bases and a per-bucket reconciliation
   (`reconcileNavBreakdown`). `get_lender_status` publishes a live covenant evaluation even before any breach
   marker exists. `get_credit_status` publishes the state-derived rating and line position.
5. **Observable and recoverable.** The observation carries `finance.cashCents`, `finance.debtCents`,
   `finance.operatingLineCents`, `finance.navCents`, the 14-day `cashFlow` wall and a high-severity
   `cash_flow:payable_wall` alert naming `project_cash_flow` (`observe-views.ts` 5304-5321).
6. **Settled and durable.** Reads never mutate, so there is nothing to settle; `dry_run` on finance-domain reads
   previews against a clone (`dry-run.ts` 27-57).
7. **Repeatable and economical.** Reads cost one round per phase, so a full orientation consumes six of ten
   morning rounds unless batched; `invokeBatch` lets them share one round.

## Findings

**LM-15 (Low) - read surfaces drop handler arguments.** `get_profit_levers` drops `focus`; `get_nav_breakdown`
drops `section`; `get_financial_report` drops `days`/`category`/`monthly` (see Stage 2). Each is a
declared-but-unexpressible capability. Fix: add each key to `READ_ARG_ALLOWLIST` in `tools/registry.ts` (or mark
the tool with an explicit per-tool read allowlist) and pin it in `tests/unit/tool-schema-parity.test.ts`.

**LM-05 lead (see Stage 5)** - `get_lender_status`'s what-if vocabulary is in the handler but not in the exported
schema.

**LM-17 lead (see Stage 6)** - `get_upcoming_obligations` does not include insurance deadlines, and its
line/covenant deadlines are gated on having a term loan.

No orientation-stage blocker: the persona can see cash, debt, line, both NAV bases, the wall, rating, borrowing
base and covenants within one round.
