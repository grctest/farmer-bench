# Stage 9 — Harvest execution and quality grading

**Result: fully functional.** Evidence class: source-verified (static).

## Gate assessment

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | `harvest_field`/work order, configure/hire-contractor and grain-header tools visible. |
| Reachable | pass | Combine + `dry_bean`-scoped grain header exist in catalog; work order binds/queues. |
| Executed | pass | Activation checks configure/header; completion calls `harvestToInventory`. |
| Effective | pass | Combine settings, rock/header mismatch and grade/dockage persist on the lot. |
| Observable/recoverable | pass | Rejected work rolls back rather than minting a lot; enabling tools emitted. |
| Settled/durable | pass | Integer-pound lot, grade, splits/FM and nutrient export persist; invariants hold. |
| Repeatable/economical | pass (source) | Second harvest works; misconfigured header fails safely. |

## Complete trace

| Attribute | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `harvest_field`, `configure_machine`, `hire_contractor`, work-order completion | `tools/registry/machinery-configure.ts:330–348`; `registry/machinery/hire-contractor.ts:894–985` | source-verified |
| Registration/availability | phase/state; `headerCoversCrop` at activation and contractor binding | `tools/registry-work-order-activation.ts:1422,1462`; `scheduler/machine-capability.ts:95,545` | source-verified |
| Handler | `checkMachineConfigure`, `headerMismatchOutcome`, `rockIngestionOutcome`, `combineRotorLossPct`, `crackedGrainDockPct` | `machinery.ts:849,984,1724,1753`; `harvest.ts:453,516` | source-verified |
| Engine mutation | `applyCropWorkOrderCompletion` → `harvestToInventory` mints one integer-pound lot with grade/dockage; `applyCombineLoss` debits standing crop | `crop-completion.ts:1738,1591`; `harvest.ts:808`; `machinery-system.ts:1498–1563` | source-verified |
| Scheduler/Night caller | scheduled harvest completion via `scheduler/index.ts` | `scheduler/index.ts:2689` | source-verified |
| Persisted state/invariants | lot quantity/grade/moisture/splits/FM and nutrient export persist; invariants per tick | `invariants.ts:127`; `crop-nutrients.ts#settleCropNutrientsAtHarvest:328` | source-verified |
| Observation/alert | `testWeight` 60 lb/bu, grade, dockage notes, enabling tools | `observability.ts:1840`; `harvest.ts#combineLossFromSettings` | source-verified |
| Ledger/NAV settlement | lot `valueCents` from settled price; NAV includes inventory | `scoring.ts:771–773`; `market-sale-paths.ts#settledLotPriceCents:476` | source-verified |
| Exact symbols | `checkMachineConfigure`, `headerCoversCrop`, `COMBINE_SETTING_WINDOWS`, `combineRotorLossPct`, `crackedGrainDockPct`, `applyCombineLoss`, `headerMismatchOutcome`, `rockIngestionOutcome`, `harvestToInventory` | `machinery.ts:849,984,1703,1724,1753`; `harvest.ts:453,516,808`; `machinery-system.ts:1498` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Matched grain header on calibrated combine; concave/fan/ground-speed windows | `machinery.ts#COMBINE_SETTING_WINDOWS:1703`, `#combineRotorLossPct:1724`, `#crackedGrainDockPct:1753`; `equipment.json:794–800` | source-verified | pass |
| Unmatched small-grain header / rock ingestion penalised rather than ignored | `harvest.ts#headerMismatchOutcome:453`, `#rockIngestionOutcome:516`; `scheduler/machine-capability.ts:915` | source-verified | pass |
| Integer pounds, 60 lb/bu test weight, severe-moisture gate ~22% | `harvest.ts#harvestToInventory:808`; `grain-handling.json:177`; `crop-quality.ts#DRY_BEAN_SEVERE_MOISTURE_PCT:2244` | source-verified | pass |
| Grade + dockage persisted on lot (splits, foreign material) | `crop-quality.ts#dryBeanDockCentsPerLb:2247`, `#DRY_BEAN_REFUSAL_SPLITS_PCT/FM_PCT:2281,2282`; `market-sale-paths.ts#lotQualityPricingInputs:185` | source-verified | pass |
| Nutrient export reconciled against soil pool | `crop-nutrients.ts#settleCropNutrientsAtHarvest:328`; callers `crop-completion.ts:1572`, `crop-completion-harvest.ts:830` | source-verified | pass |
| Rejected work rolls back rather than minting a lot | `tools/registry-work-order-activation.ts:1422–1462`; `harvest.ts#headerMismatchOutcome:453` | source-verified | pass |

## Findings / resolved
No open findings.
