# Stage 4 — Enforcement

Question: does lay-up actually protect machines through winter, or is it notice-only?

## What works

- **source-verified** lay-up is not notice-only. `layUpCoverActive`
  (`machinery-system.ts:2408-2419`) requires `layUpProtectionActive` (laid up for the current
  year or through a recorded `layUpThroughYearIndex`) and, when a shed id is recorded, a
  structure whose condition is above `STRUCTURE_FAILED_CONDITION_PCT` (20,
  `infrastructure-service.ts:27`). The cold-soak map skips protected machines
  (`machinery-system.ts:2622-2627`).
- **source-verified** `MACHINE_LAID_UP` is emitted beside the state mutation, not instead of it
  (`machinery-system.ts:2541-2550`; `machinery-logistics.ts:1689-1702`).
- **source-verified** laid-up machines are also exempt from the Night fire ignition roll
  (`machinery-system.ts:1691`) and are spared storm damage while the shed stands
  (`infrastructure-assets.ts:1453-1469`).

## Gaps

- **source-verified** there is no spring release. `laidUp` is cleared only by
  `unlay_machine`/`draw_machine_from_layup` (`machinery-logistics.ts:1827-1845, 1918-1936`) and
  never by the Night pass. Protection is `layUpYearIndex === year || layUpThroughYearIndex >=
  year` (`machinery-system.ts:2389-2399`), so a machine laid up in year 0 stays covered through
  year 1 and is then uncovered in year 2 while still reading `laidUp: true`, still occupying a
  shed slot (`machinery-system.ts:2435-2439`), still fire-exempt, and still shown as stored by
  the alert (`observe-alerts.ts:1678-1686`).
- **source-verified** the predicates diverge: `machineLaidUpForYear` (`machinery.ts:733-738`)
  gates work by exact year; `layUpProtectionActive`/`layUpCoverActive` decide cold soak;
  `machineStormSheltered` (`infrastructure-assets.ts:1453-1469`) treats an undefined
  `layUpYearIndex` as current cover; and the fire roll and shed occupancy read the bare
  `laidUp` flag. A machine can be work-available, fire-immune, storm-sheltered and occupying a
  shed at once.
- **source-verified** when the shed drops to/below 20 condition, cover silently ends
  (`layUpCoverActive`) with no machine-level notice; `coveredShedForNightLayUp` then returns
  null and emits only a generic `NO_COVERED_SHED`.
- **source-verified** no `LAY_UP_EXPIRED` or `LAY_UP_COVER_LOST` notice code exists.

## Fix

- One exported predicate for "stored this year" (protection + cover + work gate) consumed by
  cold soak, storm shelter, fire exemption, shed occupancy, alerts and scheduler gates.
- Clear or re-stamp `laidUp` at the spring boundary and publish `LAY_UP_EXPIRED`; publish
  `LAY_UP_COVER_LOST` when the referenced shed fails.
- Count only currently protected machines against shed capacity.
