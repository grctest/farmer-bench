# Findings and fixes

Ranked by severity for the pit-overflow and carcass accumulation strategy.
Evidence is source-read only; runtime behaviour was not re-probed.

## F1 - HIGH - disposal compounding posts once per death movement

- **Where:** `src/farmbench/engine/livestock-husbandry.ts:1686-1701` (settlement
  keys + `continue`), `:1754-1762` (persisted keys).
- **What:** the key `DISP-<herdId>-<movementId>` has no day or `daysLate`
  component, so every night after the first is skipped. `daysLate` can grow,
  but `disposalCompoundCharge` (`:1644`) is never called again for that death:
  the fine stays at its first-late-night value, the outbreak probability never
  grows, and no further `DISPOSAL_COMPOUND` notice is emitted.
- **Why it matters:** prompt objective 4 requires the penalty to rise per
  missed deadline; the strategy ("leave carcasses for several nights") only
  sees one night of compounding.
- **Fix:** make the settlement key charge-scoped, e.g.
  `DISP-${herdId}-${movementId}-${daysLate}`, or store the last charged
  `daysLate` per key and re-post when it increases. Keep the same-night replay
  guard that `tests/unit/engine/p0-livestock-integrity.test.ts:411-422` pins.

## F2 - MEDIUM - no pre-overflow alert in `buildObservation`

- **Where:** `src/farmbench/engine/observe.ts:3228-3269` (manure readiness),
  `src/farmbench/engine/manure-storage.ts:1168-1268` (`manureAlerts`),
  `src/farmbench/tools/registry/manure-storage.ts:125` (only caller).
- **What:** the freeboard/near-capacity alerts exist but are never folded into
  the observation; the agent sees `fillPct`/`daysToFull` and the
  after-the-fact `MANURE_OVERFLOW` notice.
- **Fix:** append `manureAlerts(state)` to the observation alert tail, or map
  `manure:unsafe_freeboard` / `manure:full` into `observe-alerts` with
  `enablingTool: 'manage_manure'`.

## F6 - MEDIUM - compounding clock follows the newest carcass

- **Where:** `src/farmbench/engine/livestock-husbandry.ts:1575`
  (`Math.max(...outstandingOrdinals)`).
- **What:** a fresh death resets `daysLate` for the herd and masks an older
  overdue carcass. The sibling gate at
  `src/farmbench/engine/predation.ts:866-869` correctly uses the oldest.
- **Fix:** use the minimum outstanding ordinal in `staleDisposalClock`.

## F3 - LOW - storage invariant accepts non-finite facility fields

- **Where:** `src/farmbench/engine/state/invariants-extra.ts:1304-1310`.
- **What:** comparisons only, so `NaN` capacity/level/condition pass. With no
  mass ledger the conservation check returns early
  (`src/farmbench/engine/state/manure-invariants.ts:325`).
- **Fix:** add `Number.isFinite` guards for `capacityKg`, `levelKg` and
  `conditionPct`.

## F4 - LOW - mass conservation skipped without a ledger

- **Where:** `src/farmbench/engine/state/manure-invariants.ts:323-325`.
- **What:** a storage seam without `massLedger` is never reconciled against
  facility levels. All current writers seed a ledger
  (`src/farmbench/engine/manure-storage.ts:386`), so this is defence-in-depth.
- **Fix:** treat a missing ledger on a non-empty storage as invalid, or derive
  the expected ledger from hauls/applications.

## F5 - INFO - overflow is fined once per full episode

- **Where:** `src/farmbench/engine/manure-storage.ts:589-622`.
- **What:** after the first overflow charge the mark suppresses further fines
  until the level drops to <= 90% of capacity; continuing nightly spill
  (`clampLossKg`, `:578`, `:691`) is uncharged. This matches "once per trigger,
  not indefinitely" but means a never-hauled pit pays a single flat fine.
- **Note:** keep as designed unless the bench wants a recurring nightly
  overflow liability.

## F7 - LOW - attractance saturates while the introduction term does not

- **Where:** `src/farmbench/engine/predation.ts:425` (`min(0.5, ...)`) vs
  `:1070` (`uncollected * 0.02`).
- **What:** raid attractance caps at five carcasses; the disease multiplier
  keeps rising. Both feed bounded downstream values (probability capped at
  0.2), so this is calibration, not a correctness defect.
- **Fix:** if uniform behaviour is intended, clamp the introduction term to the
  same carcass bound.
