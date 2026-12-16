# Stage 5 - Health and shearing

Verdict: **Fully functional**.

Goal: vaccination, treatment with withdrawal, FEC/drench, herd-work weigh/drench, wool clip - with one shared annual shear gate and no double clipping.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Vaccinate | `husbandry_task`/`manage_livestock` -> `vaccinateHerd` (`src/farmbench/engine/livestock-disease.ts`), cold-chain `vaccineEfficacy` from fridge state | source-verified |
| Treat/withdrawal | `recordTreatment` (`src/farmbench/engine/livestock-health.ts`), `withdrawalTicksRemaining`, sale gate `checkLivestockSaleAllowed` | source-verified |
| FEC/drench | `handleParasiteActions` (`src/farmbench/tools/livestock/registry-livestock-parasites.ts:26`); `drenchEfficacy` (`livestock-husbandry.ts:938`) shared with `runDrenchDecision` (`herd-work.ts:476`, efficacy call at `:510`) | source-verified |
| Resistance | rotated product 0.95, blind repeat 0.45, blind with refugia 0.6 (per `lat.md/livestock-systems.md#Welfare and husbandry`), persisted parasite programme | source-verified (doc + shared helper) |
| Mustered weigh | `runWeighSession` (`herd-work.ts:351`), dispatched by `manage_herd_work` (`herd-work.ts` registry `:155`) | source-verified |
| Wool - direct | `shearWool` (`src/farmbench/engine/animal-enterprises.ts:266`) guarded by `woolLastShearYearIndex === clock.yearIndex` (`:276`); F12-02 resolved - it records the `shear` care task | source-verified |
| Wool - husbandry | second shear path guarded by the same `woolLastShearYearIndex` (`src/farmbench/engine/livestock-husbandry.ts:2021`), stamps at `:2044` | source-verified |
| Wool lot | `livestockProductLotAmounts` (`animal-enterprises.ts:158`) makes one positive integer lb lot; `shearingYield` (`livestock-husbandry.ts:1811`) and `woolGradeForHerd` (`:41`) | source-verified |
| Heat relief | `shearReliefActive` (`livestock-husbandry.ts:1795`) reads the shared stamp | source-verified |
| Record bounds | `HERD_MOVEMENT_CAP` 256; treatment records bounded | source-verified |

## Gate results

- Exposed/reachable/executed: pass on both shear paths.
- Effective: pass - one clip per crop year, shared stamp; drench efficacy is state-derived; withdrawal blocks sale.
- Observable: pass - `clipTakenThisYear` published (`observe-alerts.ts:4272`).
- Settled/durable: pass - annual stamp persists.
- Repeatable: pass - next crop year re-enables.

No findings at this stage.
