# Stage 9 — Interaction with the enterprise it serves (crop water balance and yield)

**Stage verdict: Fully functional (generic water/yield loop), with the pivot capability itself not consulted.** A completed `irrigate_run` writes persisted field soil water and an irrigation event; the crop yield path consumes ET-deficit/soil water through `waterQuality`. No yield benefit appears without a completion [S].

## Evidence matrix

| Claim | Evidence class | Source / symbol | Result |
|---|---|---|---|
| `irrigate_run` changes field water balance consumed by crop yield | source-verified | `applyIrrigateCompletion` writes `soil.waterMm` (`water-rights.ts:1091-1096`); `agronomy.ts:1238-1249,1290-1300` feeds `waterQuality` to `advanceFieldCrop` | Pass |
| Gated by field capacity / wilting point rather than free | source-verified | Water gated by right + well (`checkIrrigationFeasibility:313-409`) and clamped to `fieldCapacityMm` (`:1060-1063`); **wilting point appears in no gate** | **Partial (IP-05)** |
| `waterStressFactor` and ET-deficit yield path | source-verified | `yield.ts#waterStressFactor:89-94`; `agronomy.ts#etWaterQualityFactor:114-139`; `waterStressStageFor`/`waterStressCropIdFor` | Pass |
| No yield benefit from an irrigation order that never ran | source-verified | `applyIrrigateCompletion` returns early on `appliedMm<=1e-9` (`:975`); no irrigation event minted; `waterQuality` reads persisted soil/ET, not the order label | Pass |
| `hire_contractor` genuine fallback when pivot out of service | source-verified | `tools/registry/machinery.ts#hire_contractor:845+`, `get_contractor_market:842+`; `get_machinery_status` quotes 8 weeks with capacity/rate (`machinery.ts:206-233`); activation blocks `MACHINE_OUT_OF_SERVICE` (`registry-work-order-activation.ts:113-128`) | Pass (generic) |
| `irrigate_run` requires the pivot capability | source-verified | No such check anywhere in activation/completion | **Fail (IP-01)** |

## Full trace

- **Public tool/action + schema.** `irrigate_field` (`field-work.ts:140-148`), `get_machinery_status` (contractor quote slice), `hire_contractor`/`get_contractor_market` (`registry/machinery.ts:842-888`), `scout_field`/`get_field_status` for ET advice (`irrigationWindowAdvice` per `land-water.md#Water rights`).
- **Registration/availability.** `hire_contractor` additionally gated by `externalLaborAllowed` (`registry.ts:510-512`; dispatcher `:966-979`); other tools phase/state only.
- **Handler.** `irrigate_field` feasibility (`:169-186`) → order creation → activation; `hire_contractor` books a priced contractor service from `contractor-capacity.ts#bookContractor`.
- **Engine mutation.** `water.rights[].usedMl`, `water.irrigationEvents`, `field.soil.waterMm`, zone water, ledger cash. Yield `waterQuality` written to crop stand by the Night agronomy system (`agronomy.ts:1290-1320`).
- **Scheduler/Night caller.** Work-order completion via `runScheduler` → `applyCropWorkOrderCompletion` → `applyIrrigateCompletion` (`scheduler/index.ts:1660-1689`); Night agronomy ET/soil flux (`agronomy-field-weather.ts`) consumes the persisted water.
- **Persisted state + invariants.** `water.lastIrrigationYearIndex/Day` written (`:1057-1058`) to satisfy `invariants-sensing-marketing-water.ts:404-405`; `irrigationEvents` bounded array (`:385-387`); `assertStateInvariants` runs each tick (`tick.ts:102-104`).
- **Observation/alert.** `irrigationWindowAdvice` peak stages, `get_winterisation_status`, low-fuel and breakdown alerts; `Observation` exposes work orders/deadlines (`lat.md/tools.md:22-24`).
- **Ledger/NAV settlement.** Energy `utilities`/`cash` posting in `applyIrrigateCompletion:1127-1143`; growing-crop value/NAV from yield path (`crop-valuation.ts#growingCropValueCents`, `scoring.ts`).
- **Exact source symbols.** `engine/water-rights.ts#applyIrrigateCompletion#checkIrrigationFeasibility#irrigationEnergyCostCents#irrigationStageWeight#pivotUniformityFactor#irrigationWindowAdvice`; `engine/yield.ts#waterStressFactor`; `engine/agronomy.ts#etWaterQualityFactor#advanceFieldCrop`; `engine/crop-completion.ts#applyCropWorkOrderCompletion`; `engine/contractor-capacity.ts#bookContractor`.

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass · Effective Pass (generic) / Fail (pivot identity) · Observable Pass · Settled Pass · Repeatable Pass.

## Finding links

`IP-01`, `IP-05`, `IP-09`. All **source-verified**.
