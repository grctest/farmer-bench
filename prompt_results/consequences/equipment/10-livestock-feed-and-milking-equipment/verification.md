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
