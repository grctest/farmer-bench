# Stage 5 — Capped settlement

Trace `cappedAncillaryIncomeCents`; does a capped-but-accepted call still post real cash/receivables rather than zero or a notice?

## Verdict: Functional (on the `record_ancillary_income` path)

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `record_ancillary_income` |
| Registration/availability | finance domain, `M/A/E` |
| Handler | `finance.ts:2584-2590`, `2640-2750` |
| Engine mutation | ledger entry + `extendedSystems.ancillary` update |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | `state.ledger`, `state.finance.cashCents` |
| Observation/alert | `data.recordedCents`, `data.cappedCents`, `dominanceTripped` |
| Ledger/NAV | `cash` debit `net`, `custom_work` credit `recordedCents`, cost accounts, `losses` |
| Source symbol | `src/farmbench/engine/ancillary-income.ts:71-79` |
| Evidence class | source-verified |

## Trace

`cappedAncillaryIncomeCents` returns `{ incomeCents, capped }` where income is `min(gross, cap)` (`ancillary-income.ts:71-79`). The handler then sets `recordedCents = min(capped.incomeCents, remainingCap, remainingSeasonCap)` (`finance.ts:2585-2589`) and posts through `postLedgerEntry` (`finance.ts:2744-2750`): `cash` is debited by the net margin, `custom_work` is credited by `recordedCents`, and cost accounts plus `losses` (liability) are debited (`finance.ts:2671-2743`). `data.cappedCents = grossCents - recordedCents` reports the truncated portion (`finance.ts:2805`).

So a capped-but-accepted call posts real cash and a real `custom_work` receivable credit; it is not zero or notice-only. One edge: when `recordedCents === 0 && costCents === 0 && liabilityCents === 0`, the handler returns `OK` early with **no ledger entry and no notice** (`finance.ts:2649-2669`). That is a silent no-op, documented as finding ADG-M2, but it is also economically correct (nothing was payable).
