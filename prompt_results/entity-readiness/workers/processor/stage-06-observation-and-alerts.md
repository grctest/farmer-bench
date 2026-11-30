# Stage 6 — Observation and alerts

## Claim under audit

Does observation disclose the processor band and the exact multiplier applied by `send_to_processing`?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `observe-views.ts:754-763` | source-verified | `priceMultiplier: reputationPriceMultiplier(record.score)` only |
| `buyer-standing.ts:100-113` | source-verified | applied multiplier also includes `regulatorComplianceFactor` |
| `markets.ts:1351-1378` | source-verified | applied payout includes welfare/transport overlay |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Observable | counterparty slice | rhythm/observation | read-only | n/a | — | band + base multiplier | — | `observe-views.ts:754-763` | source-verified |
| Gap | realized cull quote | not surfaced | — | n/a | — | displayed ≠ realized possible | — | `markets.ts:1376-1378` | source-verified (gap) |

## Verdict

**Partially functional.** Standing is observable but the applied compliance/welfare/overlay is not (**P-05**). Runtime not re-probed.

## Regression scenarios

Positive: displayed and realized per-head quotes match at a mid-band score. Negative: a mid-band score shows a stale quote; test must fail after P-05.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `VALUE_ADDED_PENDING_EXPIRY_DAYS`. Open finding(s) carried here: `P-05`. No runtime provider or full suite was run.
