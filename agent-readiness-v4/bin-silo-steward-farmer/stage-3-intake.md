# Stage 3 — Intake

Storage capacity bounds and commingling/mixing losses must be enforced at intake.

## Intended behavior

`lat.md/crop-operations#Hauling and storage` describes capacity limits and a moisture-spread mixing gate.

## What works now (source-verified)

- **F-04 FIXED:** capacity (`storageCapacityAvailable`) and the 2-point moisture-spread gate (`BIN_MOISTURE_SPREAD`) are enforced (`src/farmbench/tools/registry/storage.ts`; v3 probe-confirmed).
- **BS-02 FIXED:** a validated `bin_entry` tool (`src/farmbench/tools/registry/operations.ts:457-543`) uses `binEntryAllowed` and warns on wet warm grain.

## What is broken or missing now

- **BS-04:** `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts`) and `binGradeAfterMixing` (`src/farmbench/engine/elevator.ts`) still have no callers; live mixing is a gate + dockage.
- **BS-07:** wet-holding clocks are set only at `store_grain` (`storage.ts:1245-1275`), and the starter bin is too small for a 40-acre lot.

## Exact fixes

1. Wire the mixing helpers into shrink/settlement; stamp holding fields at harvest; add a bin-capacity path.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
