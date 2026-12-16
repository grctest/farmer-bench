# Stage 8 — Evidence and settlement

Question: does the probe show every planted zone settling exactly once, or do mixed-field operations skip zones silently?

## What works

- **source-verified** exactly-once settlement is enforced by the commit bit (`committedZones`) on the order plus the idempotent field-effect application, and each zone's harvest lot id is zone- and year-unique.
- **source-verified** skipped zones are never silent in the tool result: `planHarvestFanout`/`planPlantFanout` return an `ok:false` line with a code and `mixedFieldNotice` headlines them.
- **source-verified** the agronomy tick advances each zone once per tick (`advanceAllZones`, agronomy.ts:2124).
- **committed-artifact** zone-commit tests cover replay idempotency.

## Gaps

- The skip notice is not persisted in state, so the observation stream after the call does not retain it.
- Domain errors from `plantZone`/`harvestZone` are harness-classified.
- No committed end-to-end test plants a multi-zone field, advances it to harvest, harvests all zones and asserts exactly one lot per zone.

## Fix

- Add that end-to-end probe on a fixed seed and persist the mixed-field notice.
