# Stage 2 - Daily generation and storage dynamics (`pit`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime **not re-probed**.

## Verdict: fully functional (with an approximate projection)

Night generation, capacity clamping, overflow fine and mass conservation are
implemented and invoked from the Night finance composer.

## Evidence matrix

| Item | Source symbol (file:line) | Evidence |
| --- | --- | --- |
| Per-head estimator | `dailyManureKg` - `engine/manure-storage.ts:527-535` | source-verified |
| Night fill/draw/cure | `advanceManureStorageNight` - `engine/manure-storage.ts:558-700` | source-verified |
| Live Night caller | `finance-system.ts:53,198` (`createFinanceSystem` run, phase `night`) | source-verified |
| Herd-pool reconciliation | `manureReconciliation` - `engine/manure-storage.ts:446-465` | source-verified |
| Overflow fine by kind | `MANURE_STORAGE_KINDS[kind].overflowFineCents` - `engine/manure-storage.ts:595` | source-verified |
| Overflow notice | code `MANURE_OVERFLOW` - `engine/manure-storage.ts:601-615`; enabling tool `manage_manure` - `observe-alerts.ts:3358` | source-verified |
| Mass conservation invariant | `assertManureStorageMassConservation` - `state/manure-invariants.ts:322-361` | source-verified |
| Persisted state | `manureStorage` seam - `engine/manure-storage.ts:172-185`; last herd snapshot `:50-58` | source-verified |

## Trace

- Night: `generation = herdKg - lastHerdKg` (clamped at 0), `drawdown` from
  same-day undrawn application records (currently always 0 because every
  `apply_manure` record is stamped `storageDrawn`), then headroom-proportional
  fill across facilities.
- `acceptedKg = min(generation, headroom)`; `clampLossKg = generation - accepted`.
  Clamp loss is removed from the herd pool and recorded in the mass ledger.
- A facility at capacity posts its kind's overflow fine once per overflow
  episode (mark tracked in `manureOverflowMarks`, cleared below 90% fill).
- Ledger identity `filled - applied - hauled - windrowFeed - clampLoss ==
  sum(levelKg)` is asserted each tick.
- Balance persists in `extendedSystems.manureStorage`; `lastHerdKg` is
  re-stamped each Night so a year boundary does not replay old mass.

## Notes

`daysToFull` (`:703-717`) divides the pooled daily estimate evenly across all
facilities, so a mixed full/empty store reports the same figure for each; it is
advisory only and is surfaced in `manage_manure status`, scouting and
`buildObservation` (`observe.ts:2848-2855`).
