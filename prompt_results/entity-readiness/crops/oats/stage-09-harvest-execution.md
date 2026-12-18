# Stage 9 — Harvest execution and quality grading (oats)

**Stage result: fully functional.**
Persona: seed `1`, `realism_v1`, `standard`, 365 d. Source-verified; runtime not re-probed.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `harvest_field` / `createHarvestWorkOrder` schema admits header, combine concave/fan/speed, acres and zone keys; `parseHarvestSettingFields` carries validated settings. | `registry-work-order-harvest.ts#parseHarvestSettingFields`, `#createHarvestWorkOrder`; `tools/registry/field-work.ts` | source-verified |
| Reachable | Header must cover crop unless mismatch acknowledged; machine capability verdict binds a serviceable, in-scope header/combine; contractor fallback is capacity-bounded. | `machinery.ts#headerCoversCrop`, `#checkMachineConfigure`; `scheduler/machine-capability.ts#machineCapabilityVerdict`, `#headerMismatchOutcome`; `equipment.json#grain_header_20ft.crop_scope` includes oats | source-verified |
| Executed | `combineLossFromSettings`, `crackedGrainDockPct`, `applyCombineLoss`, `headerMismatchOutcome`, `rockIngestionOutcome`, `hasCombineLossApplied` wired into `applyCropWorkOrderCompletion`/`harvestToInventory`. | `harvest.ts#combineLossFromSettings` (called `crop-completion-harvest.ts`/`crop-zone-commit.ts`), `#headerMismatchOutcome`, `#rockIngestionOutcome`; `machinery.ts#crackedGrainDockPct`; `machinery-system.ts#applyCombineLoss` | source-verified |
| Effective | Integer bushel lot, 32 lb/bu test weight, 16% severe gate, grade/dockage persisted; 90 bu/ac ceiling bounds the lot (`yield_ceiling.quantity` in yield potential). | `crop-completion-harvest.ts` 1407–1469, 1612–1618; `oats.json#yield_ceiling=90`; `markets-tool-sell-spot.ts` ~505 severe gate | source-verified |
| Effective | Nutrient export reconciled against soil pool, capped by available N/P/K; rejected work rolls back rather than minting a lot. | `crop-nutrients.ts#settleCropNutrientsAtHarvest` (383–407); `crop-completion-harvest.ts` 830; `dispatcher.ts#invokeToolCore` (atomic per call) | source-verified |
| Effective | `straw_yielding` flag produces a real byproduct lot `L-<order.id>-STRAW` (product `straw-bedding`, kg, own value); `stubble_crop` changes residue recovery; generic `sell_product` route exists. | `crop-completion-harvest.ts` 574–584, 1619–1634; `bedding.json#straw-bedding` 12¢/kg; `markets.ts#sell_product` | source-verified |
| Effective | Regrade uses crop-specific bands: `grainTestWeightBand` 30–36 lb/bu for oats, `harvestGradeForCrop` floor 32 — not the generic 54/58 defaults. | `crop-quality.ts#grainTestWeightBand`, `#topGradeFloorForCrop`; `harvest.ts#harvestGradeForCrop` | source-verified |
| Observable / recoverable | `get_field_status` publishes field-side loss/test-weight/moisture split via `harvestExplainView`; header mismatch and rock damage produce named notices with enabling tools. | `observe-views.ts#harvestExplainView`; `observe-alerts.ts#noticeEnablingTool`; `harvest.ts#rockIngestionOutcome` | source-verified |
| Settled / durable | Ledger postings keyed by order id; `assertHarvestSummaryState` validates one row per field/crop/year; NAV includes inventory and growing crop. | `harvest-summary.ts#upsertHarvestSummary/#assertHarvestSummaryState`; `state/invariants.ts#assertStateInvariants`; `scoring.ts#scoreFarmRun` | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| combine settings, header, rock, crack live | source-verified | `harvest.ts`, `machinery.ts`, `crop-completion-harvest.ts` |
| integer bushels, 32 lb/bu, 16% gate, 90 bu/ac ceiling | source-verified | `crop-completion-harvest.ts`, `oats.json`, `grain-handling.json` |
| grade/dockage persisted | source-verified | `harvestToInventory`, `GRADE_DISCOUNTS` |
| nutrient export reconciled | source-verified | `settleCropNutrientsAtHarvest` |
| straw byproduct lot minted | source-verified | `crop-completion-harvest.ts` 574 |
| no default 56/60 leak | source-verified | `crop-quality.ts#grainTestWeightBand`, `harvestGradeForCrop` |

## Notes

`strawIncomeOnceKey`/`strawIncomeAlreadyPosted` are dead helpers (OA-06, Low); the
straw lot is nonetheless sold once through inventory consumption in `sell_product`.
