# Stage 5 — Management practices: best and worst

**Verdict: fully functional** (one Low ledger-label finding PU-08). All claims
source-verified.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Seedbed + downforce establishment | `crop-interventions.ts#plantingSeedbedFactor`/`#downForceEstablishmentFactor`; `crop-completion.ts:1027-1029` seedbed factor | source-verified |
| Seed rate 1.5 lb/ac + population check | `pumpkin.json:33-38`; `seed-populations.ts#seedPopulationForCrop`; `crop-completion.ts:1025-1026` 0.85 stand | source-verified (resolved) |
| Scouting before spraying | `application-constraints.ts#weedStageFromSeedbank`/`#weedLadderCostOrdering`; `ENABLING_TOOL_REQUIRED`/`SCOUT_REQUIRED` gate (lat.md/crops.md:15) | source-verified |
| Label / PHI / REI compliance | `tools/work-order-label-checks.ts#applySprayLabelChecks`/`#BLOCKING_LABEL_REASONS`; `work-order-planning.ts#sprayLegalContextWithBuffer` | source-verified |
| Active pollination contract / hive placement | `manage_bees`, `manage_apiary_contracts`; `bees.ts#pollinationFactor`; `crop-completion-harvest.ts#harvestPollinationValueFactor` | source-verified |
| Bloom spray beside foraging hives is lethal | `bees.ts#bloomSprayHiveRisk`; `crop-quality.ts#beeHazardYieldFactor:2078`; `crop-completion-harvest.ts#harvestBeeHazardFactor:255-282` | source-verified |
| Sprayer/planter calibration | `agronomy-spray-efficacy.ts#sprayEfficacyForField`; `crop-completion.ts#setupFactor`/`plateMeterEstablishmentFactor` | source-verified |
| Hand-picking is a real labour-bound work order | `scheduler/capacity.ts#HAND_HARVEST_LABOUR.pumpkin` = 3 crew / 8 h/ac / 12,000¢/ac (`:172-178`); `registry-work-order-harvest.ts:577-601` crew bind; `crop-completion.ts:1645-1704` ledger debit | source-verified |
| Blocked work is recoverable, not paid-and-forgotten | `scheduler/carry-over.ts#setResumeConditions`/`#autoResumeDecision`; `QUEUED` + `enablingTool` on crew shortfall | source-verified |
| Wet/frozen seedbed and untrafficable field rejected | `soil.ts#isTrafficable`; `work-windows.ts#workWindowGate`; `registry-work-order-harvest.ts` frost gate | source-verified |

## End-to-end trace

| Gate | Trace |
|---|---|
| **Exposed** | `plant_field`, `spray_field`, `harvest_field`, `fertilise_field`, `manage_bees`, `manage_apiary_contracts`, `scout_field`, `calibrate_tool`, `start_work_order`, `activate_work_order`, `manage_harvest` (crew booking), `get_action_capacity`. Schemas provider-visible; alias/normalization via `normalizeToolArgKeys`. |
| **Reachable** | Planting consumes matching seed once at bind (`scheduler/index.ts#runScheduler`); harvest binds crew via `handHarvestCrewCovers` or returns `QUEUED` with `activate_work_order` + `manage_harvest`. Spraying requires scouting where a pest profile exists. |
| **Executed** | `createOperationWorkOrder` → `maybeActivateCropWorkOrder` (`requireRunnable` binds or queues); completion `crop-operations.ts#applyFieldOperationCompletion`, `crop-completion.ts#applyCropWorkOrderCompletion`, `crop-completion-harvest.ts#applyHarvestCompletion`. Hand-harvest labour posts a balanced `labor`/`cash` entry (`crop-completion.ts:1688-1704`). |
| **Effective** | Each intervention mutates persisted stand/field state: seedbed quality, residue/tillage, spray resistance and scouting stamps, pollination factor, bee-hazard factor, bruise, and labour cost. A bloom insecticide with foraging hives sets `beeHazardLoss` and cuts fruit-set value. |
| **Observable / recoverable** | `get_field_status` publishes `bloomSprayHiveRisk`, pollination deficit and enabling tools; crew shortfall returns a specific `HAND_HARVEST_CREW_REQUIRED` code. Paused orders carry `pausedReason` and resume conditions. |
| **Settled / durable** | Labour and crop-protection debits post once per order id; harvest summary records `costCents`; invariants and once-keys prevent double-charge. |
| **Repeatable** | Calibration and residue history persist; a second season re-evaluates setup factors from persisted state. |

## Finding

- **PU-08 (Low)** — the hand-harvest labour ledger memo is hard-coded "Flower
  cut labour" for pumpkin; label only, cash/ledger balanced. Fix in
  `findings-and-fixes.md`.
