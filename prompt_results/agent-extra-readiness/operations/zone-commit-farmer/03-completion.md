# Stage 3 — Completion

Question: does `applyZoneCompletion` fold exactly one zone into the field result?

## Verdict

**Works; one low-severity duplication.** `applyZoneCompletion` is live in the scheduler tick,
folds one completed zone, splits C-owned vs D/E-gated ops correctly, and the live caller avoids a
double field-effect application. The only defect is that the idempotency stamp is *invoked twice*
(the second call is harmless/idempotent).

## What works (source-verified)

- `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` (`:57–87`):
  - refuses an incomplete zone (`:63–65`),
  - returns a strict no-op when `order.committedZones` already contains the zone (`:66–68`),
  - computes `fraction = zone.acres / order.acres` (`:69–71`),
  - applies the proportional field effect only for `ZONE_COMMITTABLE_OPS` (`:73–75`,
    constant at `:16–23`, predicate `isZoneCommittableOp` at `:29–31`),
  - returns `{ state, order: commitZone(order, zoneId), committed: true, event: ZONE_COMPLETE }`
    (`:76–86`).
- Live caller chain (no published-only helper):
  `scheduler/index.ts:1139–1177` loops `newlyCompletedZones(order, advanced)` and calls
  `applyZoneCompletion(base, committed, zoneId, completedClock)` at `:1147`; the effect event is
  pushed into the live effect stream at `:1157–1159`; the D/E commit is applied for the same zone
  via `applyZoneDECommit` at `:1167`; the memo cache is bumped once per pass at `:1182`.
- C/D-E split is real: `isZoneCommittableOp` covers till/mulch/roll/weed/stone_pick/bale_straw;
  plant/fertilize/spray/harvest/irrigate/terminate are handled by
  `crop-zone-commit.ts#applyZoneDECommit` (`:754–`, `isZoneDEOp` guard at `:768`), with
  worked-fraction-capped zone kernels (`:1373–1385` for lime, `:1394–1405` for fertilizer).
- **No double field-effect application:** the legacy whole-field completion is explicitly skipped
  for zoned C-owned orders at `scheduler/index.ts:2588–2594` (condition
  `progressed.order.zones !== undefined && isZoneCommittableOp(operation)`). For D/E orders on
  zoned fields, the single whole-field settlement is likewise skipped (`deGated && deZoned`,
  `:2653–2656`, `:2677`) and unzoned D/E orders on zoned fields fan out once per zone
  (`:2657–2670`).
- The zone-committed field state is carried into the final tick state at
  `scheduler/index.ts:1512–1543` (`zoneFieldState === null ? {...} : {...zoneFieldState, ...}`),
  so the fold survives the work-order list reconciliation.

## Gap (finding F2)

- The live path commits each zone twice: `applyZoneCompletion` already returns a committed order
  (`zone-commit.ts:83`), but `scheduler/index.ts:1154` ignores `result.order` and calls
  `commitZone(committed, zoneId)` again. `commitZone` is idempotent
  (`work-orders.ts:1380–1392`: returns the identical reference when already stamped), so
  `committedZones` receives each zone exactly once today. The duplication is a latent
  double-apply if `commitZone` ever gains a side effect. It is *not* the suspected seam of a
  doubled multiplier — the effect writer reads `committedZones.length` before this second call, so
  the multiplier is applied once.

## Fix

- Replace `committed = commitZone(committed, zoneId);` (`scheduler/index.ts:1154`) with
  `committed = result.order;` and keep `committedZones += 1;`. This removes the redundant stamp
  without changing behavior.

## Design-doc anchors

- `lat.md/scheduler.md#Coverage encoding and zone commits` (lines 35–41) —
  "`applyZoneCompletion` checks the idempotent commit bit first and stamps it on the returned
  order itself".
- `lat.md/engine-support.md#Zone commits and spatial health` (lines 77–83).
