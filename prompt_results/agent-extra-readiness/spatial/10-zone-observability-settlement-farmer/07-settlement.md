# Stage 7 — Settlement

Question: driving `applyZoneCompletion`, is the per-zone commit idempotent with no double-counted
settlement?

## What works (source-verified)

- `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` (`:57-87`) is idempotent:
  `if (order.committedZones?.includes(zoneId) === true) return {state, order, committed:false,
  event:null}` (`:66-68`); only the first call stamps the bit via `commitZone` (`:83`) and emits a
  single `ZONE_COMPLETE` event (`:76-80`). The proportional field effect
  (`applyProportionalFieldEffect:90-212`) composes `factor^(zoneAcres/orderAcres)` and normalizes
  headland (`:101-111`); integral ops (stone_pick, bale_straw) fire only on the final zone
  (`:186-205`).
- `src/farmbench/engine/scheduler/work-orders.ts#commitZone` (`:1380-1392`) returns the **identical
  order reference** on a repeat commit; `newlyCompletedZones` (`:1363-1373`) yields a zone only on
  the transition from not-complete to complete. Live caller: `applyZoneCompletion` ←
  `src/farmbench/engine/scheduler/index.ts:1147` inside the `for (zoneId of newlyCompletedZones)`
  loop (`:1140-1175`), so a replay cannot re-enter the loop for the same zone.
- D/E settlement idempotency is independent and consistent: `applyZoneDECommit`
  (`crop-zone-commit.ts:754`) is called once per zone at `:1167` and returns state unchanged for an
  already-planted zone (`:786-793`) or an unready/PHI-blocked/no-stand harvest (`:1006-1029`). Whole-
  field fan-out at `scheduler/index.ts:2661` only runs for orders with `zones === undefined`, and
  the legacy whole-field completion is explicitly skipped for zoned D/E orders
  (`!(deGated && deZoned)`, `:2686`), so no second application. Live chain:
  `newlyCompletedZones` → `applyZoneCompletion` (field effect + commit bit) →
  `applyZoneDECommit` (per-zone stand effect) → `notifyZoneCommits` (`:1175`, memo-only).
- `lat.md/engine-support.md#Zone commits and spatial health` and `lat.md/scheduler.md` describe
  this contract; code matches. Committed tests for replay idempotency exist
  (`tests/unit/engine/work-orders-zones.test.ts`, read as artifact; not run).

## What is broken / missing (Low)

- `applyZoneCompletion` throws a raw `TypeError` for an incomplete zone
  (`zone-commit.ts:63-65`), harness-classified at a boundary. It is an internal guard and the
  scheduler only calls it on newly-complete zones, so practical impact is limited; worth typing
  for consistency with the rest of the error model.
- Redundancy (not a double-count): `applyZoneCompletion` calls `commitZone` internally (`:83`) to
  build `result.order`, while the caller ignores `result.order` and calls `commitZone(committed,
  zoneId)` again (`scheduler/index.ts:1154`) on the same base order. Both calls see the same input
  and produce the same committed order; state effect is applied once. Assigning `result.order`
  directly would remove the redundancy but is not a correctness defect.

## How to fix

- Throw `FarmBenchError` with a `ZONE_INCOMPLETE` code in `applyZoneCompletion` and `commitZone`.
- In `scheduler/index.ts:1147-1155`, assign `committed = result.order` and drop the second
  `commitZone` call; add an assertion that `result.committed === true` for a newly completed zone.
- Keep the stand-based idempotency guards in `applyZoneDECommit`; add a fixed-seed replay test that
  calls the scheduler twice over the same completed zone and asserts one lot and one
  `ZONE_COMPLETE` event.

## Evidence

- File/symbol pairs with live-caller chains above (source-verified). No runtime probe executed.

## Resolved since prior audit

- Prior report's "zone completion is committed twice by the live caller" is re-examined: the two
  `commitZone` calls operate on the same input order and are idempotent, so this is redundancy, not
  double settlement. The exactly-once guarantee itself is confirmed intact.
