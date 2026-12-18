# Stage 7 — Growth and monitoring

Verdict: **fully functional** (all gates pass). Evidence: source-verified.
Not runtime-probed.

## End-to-end trace

| Link | Current evidence |
|---|---|
| Public tool / schema | `get_field_status` (order 1.5, `observe`, phase `*`), `get_crop_guide` (7.5), `get_observation`, `scout_field`, `get_action_capacity`. |
| Registration / availability | read entries phase `*`; no hidden prerequisite. |
| Handler → engine mutation | read-only in this stage; stand advances in `agronomy.ts#createAgronomySystem` via `phenology.ts#createCropStand`, `#gddForDay`, `#stageForStandGdd`, `advanceCropStandTick` (live per-day authority; the prompt-named `advanceStandDayWithClimate` is test-only), `#dailyQualityProduct`, `#effectiveGddForDay`, `#photoperiodFactor`, `#solarGddModifier`. |
| Scheduler / Night caller | `runTick` order: `agronomy` after `scheduler`; night blight pressure written in `agronomy.ts` lines 1541–1570. |
| Persisted state / invariants | `stand.stage`, `gddAccrued`, `gddTarget`, `cumulativeQuality`, `qualityHistory`, `predictedFloweringDay`, `plantingFitness`; `dailyQualityProduct` folds stress into the persistent product. |
| Observation / alert | field status publishes population/stand factors, water & N stress (with `waterStressKyDiagnostics`), blight pressure + `blightProtectantWindow`, flowering day, harvest readiness and enabling tools; stage alias for potato published in `get_crop_guide`. |
| Ledger / NAV | `crop-valuation.ts#growingCropValueCents` marks the standing crop (`yieldPotential × cumulativeQuality × GDD progress`, 20 % harvest cost) with the 0.85 scoring haircut owned by `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`. |

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Stand advances day by day with climate | `phenology.ts#advanceCropStandTick`, `#gddForDay`, `#stageForStandGdd`, `#solarGddModifier`, `#VERNALIZATION_REQUIRED_CHILLING_HOURS` | source-verified | live; stage authorities are the renamed symbols noted in the prompt |
| `dailyQualityProduct` is stage-gated and geometric | `phenology.ts#dailyQualityProduct`; `crops.md` (design) | source-verified | live |
| Potato stages planted → emergence → vegetative → flowering → grain_fill → mature | `catalog/data/crops/potato.json` GDD basis `season`; `get_crop_guide#bulletin.stages`; potato alias note maps tuber initiation/bulking to vegetative/grain_fill and vine kill to mature | source-verified | live; machine-readable alias map is emitted only for canola/dry_bean/soybean/sunflower — potato gets prose only |
| Blight pressure observable at field status | `observability.ts` lines 870–884 (`blightPressure`, `blightProtectantWindow`, `enablingTool: spray_field`), 1112 (`blightPressure`) | source-verified | live — a missing observation would have been a real finding; none found |
| Population / water stress / N stress / flowering day published | `observability.ts` lines 713–718, 910–949; `waterStressKyDiagnostics` live per prompt notes | source-verified | live |
| Next enabling tool disclosed | `get_field_status` emits `enablingTool` on alerts (e.g. `spray_field`, `harvest_field`, `sign_forward_contract`, `start_work_order` for plow) | source-verified | live |

No open findings. Growth-stage publication is source-verified, not runtime-probed.
