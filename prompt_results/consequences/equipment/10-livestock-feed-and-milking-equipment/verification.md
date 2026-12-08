# Verification

## Run identity

seed 42, `standard`, "standard diversified farm", 365 days (730 for carryover), observability full, livestock herd, perturbation baseline, difficulty standard, stance pragmatist. **Runtime not re-probed.**

## Verified (source-verified)

- Catalog ids: `tmr_mixer:918`, `milking_parlor:945`, `bulk_tank:973` (`src/farmbench/catalog/data/equipment.json`).
- Absent from opening fleet: grep of `src/farmbench/engine/scenario.ts` finds no such ids; opening herd `H-001 layer` (`scenario.ts:228-242`).
- `dairyBootstrapPath` (`engine/dairy-operations.ts:71`), `tankCoolingOk` (`:175`), `servicedCoolerCapacityCPerTick` (`:283`).
- `feedHazardFromCatalog` (`engine/livestock-ration.ts:367`), `rationSwitchPenalty` (`:460`).
- Calibration kinds include `tmr_mixer`, `milking_parlor` (`engine/calibration.ts:54-95`).

## Not verified

- No run; no probe. Acquisition/milking workflow, mixer/parlor/tank wear, cleanout/incident, replay idempotency, 730-day carryover.

## Queries

- `export (function|const) (... dairyBootstrapPath|tankCoolingOk|servicedCoolerCapacityCPerTick|rationSwitchPenalty|feedHazardFromCatalog ...)` over `engine`.
- `starting_fleet|tmr_mixer|milking_parlor|bulk_tank` over `engine/scenario.ts`.
- Catalog id grep over `catalog/data/equipment.json`.

## Evidence summary

source-verified: catalog ids, dairy/ration helper symbols, calibration kinds. runtime-probed: none. historical: none.

## Enhancement pass

Re-verified from current source (no bash, no runtime; read/grep/glob only):

- `equipment.json:918/945/973`; `scenario.ts:228-242` (opening `H-001` layer, 60 head); `dairy-operations.ts:71-120` (`dairyBootstrapPath`), `:175-180` (`tankCoolingOk`), `:283-291` (`servicedCoolerCapacityCPerTick`); `livestock-ration.ts:367-382` (`feedHazardFromCatalog`), `:460-472` (`rationSwitchPenalty`); `calibration.ts:47-99` (`CALIBRATION_KINDS`, worker hours, intervals).
- `machinery-repair.ts:45-48` (`repair_machine` entry; report cited `:47`).
- Added checks this pass: `MAX_PROTECTED_STRUCTURES`-style caps are not relevant here, but calibration-stamp consumers were enumerated: `machinery-system.ts:1000-1011`, `:1206-1212`, `:1503-1507`, `dairy-operations.ts:469-477`, `forage.ts:1274`, `crop-completion.ts:915`, `crop-completion-harvest.ts:810`, `crop-operations.ts:834,1747`. None reads the `tmr_mixer` or `milking_parlor` stamp (NEW-01).
- `animal-care.ts:2000-2016` returns `capacityL: BULK_TANK_CAPACITY_L`; `registry-livestock.ts:1545-1562` compares occupancy against `tank.milkCapacityL` (NEW-02).

Could not re-verify: acquisition/milking workflow end-to-end, machine wear for the three assets, cleanout/incident settlement, 730-day carryover, replay idempotency - require a run or probe (runtime not re-probed; no dispatcher probe authorized).

Evidence-class summary for this pass: source-verified 1 scope note (F1) + 2 new findings (NEW-01 Medium, NEW-02 Low); runtime-probed none; committed-artifact none; historical none.
