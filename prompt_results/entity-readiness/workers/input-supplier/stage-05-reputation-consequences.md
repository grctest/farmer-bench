# Stage 5 — Reputation consequences

## Claim under audit

Is the correct per-supplier key written on settlement/cancellation and read by later orders?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `input-supplier-standing.ts#withSupplierSettlementStanding:24-53` | source-verified | `recordInputSupplierStanding(..., supplierId)` once per settled order |
| `input-market.ts:392-413` | source-verified | cancellation dock via `recordInputSupplierStanding(..., order.supplierId)` |
| `input-market.ts:624-625` | source-verified | later orders read the same per-id key |
| `input-supplier-standing.ts#inputSupplierSettlementKey:13-15` | source-verified | replay marker per order |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Executed | settled order | delivery marker | +1/+2 per-id + global | Night settle | reputation + marker | delta in data | cash ledger | `input-supplier-standing.ts:24-53` | source-verified |
| Effective | next order | per-id score read | changed availability/quote | n/a | score persists | quote | — | `input-market.ts:624-628` | source-verified |
| Guard | replayed delivery | marker check | delta 0 | n/a | no second gain | — | — | `input-supplier-standing.ts:31-32` | source-verified |

## Verdict

**Mostly functional — I-01 RESOLVED.** Per-id keys are live and replay-safe. The global mirror caveat is documented. Runtime not re-probed.

## Regression scenarios

Positive: a settled order through supplier A moves only A's quote. Negative: a re-delivered order must not earn a second standing bump.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `PESTICIDE_STORAGE_CENTS_PER_L`, `STORAGE_EFFICACY_HALF_LIFE_DAYS`. Open finding(s) carried here: `I-01`. No runtime provider or full suite was run.
