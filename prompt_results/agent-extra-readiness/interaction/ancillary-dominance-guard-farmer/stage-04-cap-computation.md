# Stage 4 — Cap computation

Trace `phaseAncillaryCapCents`; is the phase cap applied to every call, and does it reflect documented phase rules?

## Verdict: Partial

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `PHASE_CAP_CENTS` table |
| Registration/availability | exported via public engine barrel |
| Handler | `finance.ts:2578-2581`; `custom-job-market.ts:411-415` |
| Engine mutation | none |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | `extendedSystems.ancillary.recordedThisPhaseCents` |
| Observation/alert | none |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/ancillary-income.ts:21-26`, `45-51` |
| Evidence class | source-verified |

## Trace

`PHASE_CAP_CENTS` = morning 6,000 / afternoon 9,000 / evening 4,500 / night 3,000 cents (`ancillary-income.ts:21-26`). `record_ancillary_income` maps a night clock to `evening` (`finance.ts:2560-2562`) and computes `remainingCap = cap - alreadyRecorded` for the same day/phase/season (`finance.ts:2571-2579`), then bounds the posting by `remainingCap` (`finance.ts:2585-2589`). This is a correct **cumulative** per-phase cap on that path.

The second live path, `acceptCustomJob` (`custom-job-market.ts:329`), computes `cappedAncillaryIncomeCents(grossCents, phase)` and `min(capped, seasonRemaining)` (`custom-job-market.ts:411-415`) but keeps **no per-phase cumulative counter**. Each accepted job in the same phase can therefore collect up to the full phase cap again. It also derives season income from its own `jobs.settled` rows (`custom-job-market.ts:393-404`), not from `extendedSystems.ancillary`, so the two paths do not share one phase or season ledger.

See findings ADG-H1 and ADG-H2.
