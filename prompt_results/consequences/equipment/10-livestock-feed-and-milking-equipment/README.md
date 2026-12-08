# Livestock feed and milking equipment consequence audit

Scope: `tmr_mixer`, `milking_parlor`, `bulk_tank` and the ration/milking/cooling engine procedures they drive.

Run identity: seed 42, `standard`, "standard diversified farm", 365 days (730 for carryover), observability full, livestock herd, perturbation baseline, difficulty standard, stance pragmatist. **Runtime not re-probed.**

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).

- Technical support: **Partially functional**. Ration evaluation, feed hazard, ration switch penalty, milk SCC/grade, tank cooling, dump notice and dairy bootstrap are implemented (`src/farmbench/engine/livestock-ration.ts`, `dairy-operations.ts`). Full mixer/parlor/tank wear and milking-window chains were not traced.
- Economic result: **Not verifiable**. No run was executed; the opening herd is a layer flock and dairy needs bootstrapping.

## Enhancement pass

Enhancement pass (source re-verification, runtime not re-probed): 1 confirmed, 0 corrected, 0 invalidated, 2 new. NEW-01 (Medium): the `tmr_mixer`/`milking_parlor` calibration stamps are never read by ration or milk settlement even though the tool advertises those effects (`calibration.ts:54,56`; `machinery-logistics.ts:118`). NEW-02 (Low): tank capacity has two authorities - `attach_tank` publishes `BULK_TANK_CAPACITY_L` while collection gates on the bound machine's `milkCapacityL` (`animal-care.ts:2013` vs `registry-livestock.ts:1545-1562`). Details in `findings-and-fixes.md` and `verification.md`.

## Evidence

- Catalog ids present: `tmr_mixer:918`, `milking_parlor:945`, `bulk_tank:973` (`src/farmbench/catalog/data/equipment.json`).
- Not in the opening structures/fleet: grep of `src/farmbench/engine/scenario.ts` finds no `tmr_mixer|milking_parlor|bulk_tank`; the opening herd is `H-001 layer` (`scenario.ts:228-242`).
- `dairyBootstrapPath` (`engine/dairy-operations.ts:71`), `tankCoolingOk` (`:175`), `servicedCoolerCapacityCPerTick` (`:283`), `feedHazardFromCatalog` (`engine/livestock-ration.ts:367`), `rationSwitchPenalty` (`:460`).
- Calibration kinds include `tmr_mixer` and `milking_parlor` (`engine/calibration.ts:54-95`).

## Files

`gate-01..10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

Caveats: no tests/lint/typecheck/lat/provider; horizon nominal.
