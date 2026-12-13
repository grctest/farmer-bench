# Findings and fixes

Ranked by severity for the hive-multiplier strategy. Evidence is source-read
only; runtime behaviour was not re-probed.

## F1 - HIGH - split recovery window is never enforced

- **Where:** `src/farmbench/engine/apiary-gates.ts:15-22`, `:113-115`,
  `:126-131`; split handler
  `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1126-1210`.
- **What:** `lastSplitTick` is declared and read but never written by any
  writer, and `splitRecoveryUntilTick` has no caller. The `SPLIT_RECOVERY_DAYS`
  blocker can never fire after a real split, so back-to-back splits are
  possible.
- **Fix:** on a successful split, stamp
  `lastSplitTick: splitRecoveryUntilTick(state.clock.ticks, recoveryDays)` on
  both the parent and the daughter before persisting, and pass the catalog
  `requeening_recovery_days` used by `splitGate`.

## F3 - MEDIUM - `effectiveHives` ignores population size and queen status

- **Where:** `src/farmbench/engine/bees.ts:793-807`, consumed by
  `pollinationFactor` (`:700-725`).
- **What:** each colony contributes `healthPct/100 * placementFactor` once its
  population is non-zero. A split turns one colony into two entries with the
  same combined health weight, roughly doubling pollination credit while
  conserving bees; a queenless daughter counts fully.
- **Fix:** weight by population (for example against a published full-colony
  population) and/or require `queenStatus === 'queenright'`, so the hive credit
  tracks real pollinating capacity.

## F4 - LOW - `deriveSplitReady` disagrees with the authoritative gate

- **Where:** `src/farmbench/engine/bees.ts:346-355` vs
  `src/farmbench/engine/apiary-gates.ts:87-124`.
- **What:** the helper omits the 50% health check, the split-recovery check and
  the season cutoff, so it can advertise a split that `splitGate` refuses. It
  is only used by tests (`tests/unit/engine/bees.test.ts:747-766`), but
  `lat.md/livestock.md#Apiary` documents it as the readiness readout.
- **Fix:** implement `deriveSplitReady` as
  `splitGate(entry, ticks).ready`, or delete it and update the docs.

## F2 - INFO - the daughter starts queenless and is immediately split-eligible

- **Where:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1160-1176`.
- **What:** the daughter is `queenless`, and with F1 unfixed the recovery window
  does not stop a further split of the parent. The queenless state is honest,
  not phantom; the fix belongs to F1.

## Verified paths (no finding)

- Split health/withdrawal gate:
  `src/farmbench/engine/apiary-gates.ts:101-109`,
  `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1032-1068`.
- Monotonic id allocation and high-water persistence:
  `src/farmbench/engine/apiary-gates.ts:48-73`.
- High-water behind live ids fails closed:
  `src/farmbench/engine/state/invariants-livestock.ts:437-449`; duplicate ids:
  `src/farmbench/engine/state/invariants.ts:1287`.
