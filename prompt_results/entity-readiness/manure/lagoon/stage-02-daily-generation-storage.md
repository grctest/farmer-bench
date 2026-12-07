# Stage 2 - Daily generation and storage dynamics (`lagoon`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime **not re-probed**.

## Verdict: fully functional (with an approximate projection)

## Evidence matrix

| Item | Source symbol (file:line) | Evidence |
| --- | --- | --- |
| Per-head estimator | `dailyManureKg` - `engine/manure-storage.ts:527-535` | source-verified |
| Night fill/draw/cure | `advanceManureStorageNight` - `engine/manure-storage.ts:558-700` | source-verified |
| Live Night caller | `finance-system.ts:53,198` | source-verified |
| Herd-pool reconciliation | `manureReconciliation` - `engine/manure-storage.ts:446-465` | source-verified |
| State-derived overflow fine | `MANURE_STORAGE_KINDS[facility.kind].overflowFineCents` - `engine/manure-storage.ts:595` (lagoon = 18,000c, the largest) | source-verified |
| Overflow notice | `MANURE_OVERFLOW` - `engine/manure-storage.ts:601-615`; enabling `manage_manure` `observe-alerts.ts:3358` | source-verified |
| Mass conservation | `assertManureStorageMassConservation` - `state/manure-invariants.ts:322-361` | source-verified |
| Persisted state | `manureStorage` seam `engine/manure-storage.ts:172-185`; `manureStorageLastHerdKg` `:50-58` | source-verified |

## Trace

- Night computes `generation = herdKg - lastHerdKg` (clamped at 0), fills only
  available headroom, records clamp loss, and posts the lagoon's 18,000c
  overflow fine once per overflow episode.
- Fill is headroom-proportional across facilities; `lastHerdKg` is re-stamped
  each Night so the delta is not replayed across a tick or year boundary.
- The mass ledger identity is asserted each tick, and the `manureStorage` seam
  persists in `extendedSystems`.

## Notes

`daysToFull` (`:703-717`) is an advisory even split of pooled generation across
facilities; it is published by status, scouting and `buildObservation`
(`observe.ts:2848-2855`).
