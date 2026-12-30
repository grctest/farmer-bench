# 5. Operation and capacity.

## Scope

Barn head capacity and shed square footage are real constraints on daily operation. Verify livestock placement refuses to exceed barn capacity, that equipment lay-up consumes shed space and is idempotent, and that a work order binding an operator or contractor hours is required and queued when busy. Check that putting a machine into lay-up removes it from field availability and that drawing it out restores availability without minting condition.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Placement refuses over-capacity | `checkHousingCapacity` in `invokeMoveHerd`; `HOUSING_FULL` payload | source-verified + in-process source evaluation | Passes |
| Lay-up consumes shed floor area | `coveredShedForLayUp` → `freeSqFt = shed.capacity - occupied * SHED_SQ_FT_PER_IMPLEMENT`; `SHED_FULL` with `freeSqFt`/`requiredSqFt` when < 200 | source-verified | Passes; 3 000 sq_ft = 15 slots |
| Lay-up is idempotent | `lay_up_machine` returns `ALREADY_LAID_UP` when `laidUp === true && layUpYearIndex === clock.yearIndex`; posts one 8 500c ledger line only on success | source-verified | Passes |
| Lay-up refuses on a failed/full shed | `SHED_FAILED`, `SHED_FULL`, `NO_COVERED_STORAGE` non-destructive codes; nothing is charged on rejection | source-verified + in-process source evaluation | Passes (`barn` as `structureId` → `NO_COVERED_STORAGE`) |
| Lay-up removes the machine from field availability | `machineLaidUpForYear` (`machinery.ts:778`) gates `machineCapabilityVerdict` (`machine-capability.ts:195`), work-order activation (`registry-work-order-activation.ts:1446`), capacity (`scheduler/capacity.ts:384,438`), configure, refuel, dairy collect | source-verified | Passes |
| Draw-out restores availability without minting | `draw_machine_from_layup` / `unlay_machine` clear `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `layUpDay`, `sprayerLayUp`; `draw_machine_from_layup` leaves condition/resale untouched | source-verified + committed-artifact (BMS-05) | Passes |
| Work-order/hours binding for lay-up | `lay_up_machine` only refuses when the machine has an active/reserved work order (`MACHINE_BUSY`); it does **not** require an operator or contractor booking | source-verified | **Documented deviation**: lay-up is a synchronous priced action, not a work order. The prompt's "work order binding ... required" holds for construction (`start_work_order` + `activate_work_order` with a construct-capable loader) and repair, not for lay-up |
| Stale lay-up occupancy | `coveredShedForLayUp` and `coveredShedForNightLayUp` count `laidUp === true` with **no year filter**; `layUpProtectionActive` expires on `layUpThroughYearIndex` | source-verified | **Fails across a year boundary** — F-BMS-03 |

## Trace

- **Exposed**: `lay_up_machine` (`machinery`, `M/A/E`, closed schema incl. `machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run`), `unlay_machine`, `draw_machine_from_layup`.
- **Reachable**: always admitted in `M/A/E`; the only gates are cash (8 500c), a standing shed, free floor area and a free machine.
- **Executed**: handler → `postLedgerEntry` (repairs debit / cash credit) → machines array map → notice append.
- **Effective**: `machineLaidUpForYear` is consulted by scheduler, capability, capacity and activation, so the machine really leaves the field; `layUpStructureId` feeds `machineStormSheltered` and `layUpCoverActive`.
- **Observable**: precedence codes `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `PREVIEW_ONLY`; `PREVIEW_ONLY` echoes cost and `daysUntilFreeze`.
- **Settled**: one ledger line per accepted lay-up; `MACHINE_LAID_UP` notice.
- **Repeatable**: the shed floor is re-computed from `state.structures` each call; a rebuilt shed (same id) restores the same 15 slots.

## Status

- Evidence class: `source-verified` + in-process source evaluation + committed-artifact
- Runtime probe: not performed
- Outcome: **mostly functional**; stale-year occupancy defect (F-BMS-03)

