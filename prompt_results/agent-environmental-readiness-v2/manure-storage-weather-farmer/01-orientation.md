# Stage 1 — Orientation

Question: does status expose design capacity, freeboard, fill fraction, MMP cadence and turn-due state?

## What works

- **source-verified** `manureStorageFor(state)` returns the facility list with `capacityKg`, `levelKg`, kind and condition; `manureAlerts` reports reconciliation, freeboard, overflow and compost states.
- **source-verified** `mmpCadenceStatus(state, mmpRequired)` (`src/farmbench/engine/manure-management.ts:152`) publishes the P-Index/soil-test/anniversary cadence, and `manureManagementStatus` reports standing and fees.
- **source-verified** the manure-storage tool group (`src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries`) exposes status, register, haul, apply-compost and this-year haul usage.

## Gaps

- **committed-artifact** the prompt notes the status read returns alert ids without their messages; an agent sees an id but not the reason text.
- Fill fraction and freeboard are derivable from level/capacity but are not published as fields with a threshold flag.
- The turn-due state for a compost windrow is a `cured` flag; the labour due to turn it is not previewed.

## Fix

- `src/farmbench/engine/manure-storage.ts#manureAlerts`: include each alert's `message`,
  `severity` and `enablingTool`, and add `fillFraction`, `freeboardKg` and `turnDue`.
