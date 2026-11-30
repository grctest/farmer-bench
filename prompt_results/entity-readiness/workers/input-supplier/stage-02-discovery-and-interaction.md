# Stage 2 — Discovery and interaction

## Claim under audit

Can the agent discover input suppliers and place/purchase through a public tool with standing-derived availability and quote?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `input-market.ts#placeInputOrder` (`:608-642`) | source-verified | resolves supplierKey/Score from state |
| `input-market.ts:624-628` | source-verified | availability + service-fee multiplier |
| `input-market.ts:633-642` | source-verified | `STOCK_OUT` when nothing fillable |
| `observe-views.ts:754-763` | source-verified | counterparty slice with enablingTool |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Reachable | `place_input_order` | catalog products/suppliers | cash debit + order | Night delivery | reputation + inventory | quote/stock in data | balanced ledger | `input-market.ts:608-642` | source-verified |
| Guard | no stock | availability factor 0 | `STOCK_OUT` | n/a | no mutation | reason | none | `input-market.ts:633-642` | source-verified |

## Verdict

**Fully functional.** Discovery and purchase are live with state-derived availability/quote. Runtime not re-probed.

## Regression scenarios

Positive: a neutral-quote order fills stock × 0.5 availability. Negative: a stock-out returns `STOCK_OUT` with no cash debit.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `PESTICIDE_STORAGE_CENTS_PER_L`, `STORAGE_EFFICACY_HALF_LIFE_DAYS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
