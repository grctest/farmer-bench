# Stage 6 — Observation and alerts

## Claim under audit

Do status tools disclose supplier standing, availability and the next enabling tool?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `observe-views.ts:754-763` | source-verified | generic counterparty slice with score, band, priceMultiplier, enablingTool |
| `input-market.ts:624-628` | source-verified | availability/quote derived from persisted score |
| `input-market.ts:633-642` | source-verified | `STOCK_OUT` reason in data |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Observable | counterparty slice / quote tools | available | read-only | n/a | — | band + multiplier + enablingTool | — | `observe-views.ts:754-763` | source-verified |
| Observable | stock-out | order attempt | clean reject | n/a | — | reason | none | `input-market.ts:633-642` | source-verified |

## Verdict

**Mostly functional.** Standing and availability/quote are observable; only the stale comment (**I-02**) misstates numbers. Runtime not re-probed.

## Regression scenarios

Positive: observation shows the supplier band and enabling tool after settlement. Negative: a hidden standing change must surface next observation.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `PESTICIDE_STORAGE_CENTS_PER_L`, `STORAGE_EFFICACY_HALF_LIFE_DAYS`. Open finding(s) carried here: `I-02`. No runtime provider or full suite was run.
