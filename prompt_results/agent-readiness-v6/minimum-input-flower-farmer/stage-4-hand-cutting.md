# Stage 4 — Hand cutting (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Repeat cuts are gated to the bloom window, mint unique lots, and now carry a real per-cut labour charge.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| hand-cut gate/window | `engine/phenology.ts#flowerStandHarvestReady`, `flowerCutCycleForYear`; `tools/registry-work-order-harvest.ts:126-133` | source-verified | supported |
| unique lot id per cut | `engine/crop-completion.ts:1306` `id: FL-${order.id}` (namespaced, not `L-`) | source-verified | supported |
| per-cut labour charge | `engine/crop-completion.ts:1359-1399` — `Flower cut labour` ledger debit `labor` / credit `cash` | source-verified | **MI-04 fixed** |
| owner hours / fatigue / skill | `workerSkillFactor` (`engine/workforce.ts:1114`) divides labour cost and scales lot value | source-verified | supported |
| scheduler/Night execution | `engine/scheduler/index.ts#runScheduler` → `applyCropWorkOrderCompletion` | source-verified | supported |
| labour capacity | `createLaborSystem`/`dailyLaborCycle`, `handHarvestLabourRequirementForCrop` (`scheduler/capacity.ts:122`) | source-verified | supported |

**Trace:** `harvest_field` work order → `registry-work-order-harvest.ts` gate → `invokeTool` → `crop-completion-harvest.ts:360` → `applyFlowerHarvestCompletion` → positive `bunch` lot, field history, ledger labour line, NAV inventory. Idempotency: cut window/cycle count prevents re-cutting an exhausted stand. `assertHistoryAndGradedLots` holds after tick.

**Verdict: supported (MI-04 resolved; no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `applyFlowerHarvestCompletion`, `NO_COOLER_TEMPERATURE_C`, `advanceFlowerQuality`, `flower_cull`, `buyerStandingBlock`. Historical stage analysis above is retained.
