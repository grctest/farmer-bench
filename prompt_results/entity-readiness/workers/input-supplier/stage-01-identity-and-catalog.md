# Stage 1 — Identity and catalog

## Claim under audit

Is `COUNTERPARTY.inputSupplier` a real, resolvable reputation key for input purchases, including per-supplier ids?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#COUNTERPARTY:18-42` | source-verified | `inputSupplier:'input_supplier'` at `:41` |
| `reputation.ts#inputSupplierReputationKey:309-313` | source-verified | `input_supplier:<supplierId>` |
| `reputation.ts#getInputSupplierReputationScore:315-324` | source-verified | per-id key with global fallback |
| `reputation.ts#createReputationState` | source-verified | global key pre-seeded at 50 |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | input purchase tools | registry entries | order + standing write | Night settlement | `state.reputation` | score/band | cash debit + quote | `input-market.ts#placeInputOrder` | source-verified |
| Identity | per-id keys | catalog supplier ids | resolved at reader/writer | n/a | reputation | — | — | `reputation.ts:309-324` | source-verified |

## Verdict

**Mostly functional.** Real key with per-supplier resolution; the global fallback remains for id-less suppliers (I-01 caveat). Runtime not re-probed.

## Regression scenarios

Positive: two supplier ids hold independent scores. Negative: an order through supplier A must not move supplier B's score.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `PESTICIDE_STORAGE_CENTS_PER_L`, `STORAGE_EFFICACY_HALF_LIFE_DAYS`. Open finding(s) carried here: `I-01`. No runtime provider or full suite was run.
