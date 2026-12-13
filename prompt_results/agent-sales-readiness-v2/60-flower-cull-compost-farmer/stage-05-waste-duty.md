# Stage 5 - Waste duty gate: does an unmanaged cull flower cost cash or only notice?

## Probe

Command (not run in this source-only batch): seed 1, leave a cull flower lot unmanaged through a Night waste inspection and diff cash and standing. Seed 1. No observed result is claimed.

## Source inspected

- `WASTE_DUTY_KINDS` (`waste-system.ts:91-103`): container_return, chemical_disposal, spill_cleanup, used_oil, tyres_batteries, plastic_twine, dead_stock, manure_storage, dust_control, well_decommission, noxious_weeds. **No flower-cull duty.**
- `chargeWasteDuty` (`:172-195`) posts `utilities` debit / `cash` credit for a duty.
- `wasteStandingHit` (`:448`) and the inspection sample (`WASTE_INSPECTION_SAMPLE_SIZE = 3`) live in the Night waste pass.
- `expiredProductApplied(expired, applied)` (`:388-393`) is a two-line predicate with no production caller (only `public/engine.ts` re-export and `tests/unit/engine/waste-ancillary-income.test.ts`).

## Assessment

Partial (F2, medium): there is no flower-cull duty, so unmanaged cull flowers are not levied or standing-hit by the waste system; the only costed exit is `disposeFlowerLot` via a donation/forced-sale attempt. `expiredProductApplied` is an advisory/no-caller helper (low): I rank it low rather than high because it is a trivial predicate with no value path, and no mechanic depends on it.

Fix: add a `flower_cull` `WasteDutyKind` with a published cost band and include it in the inspection sample when cull lots are on hand and unmanaged; or wire `expiredProductApplied` into the flower expiry check so the predicate has a caller.

Runtime: not re-probed.
