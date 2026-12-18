# Stage 5 — Management practices: best and worst

**Result: fully functional.** Evidence class: source-verified (static).

## Gate assessment

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | Seedbed, planting, spray, tillage and work-order tools all provider-visible. |
| Reachable | pass | Opening inventory/cash supplies seed, labour and implements; contractor fallback exists. |
| Executed | pass | Work orders bind or queue resources; completion calls `applyCropWorkOrderCompletion`. |
| Effective | pass | Interventions mutate persisted stand/soil state and affect yield/grade. |
| Observable/recoverable | pass | Blocked work emits actionable enabling tools and non-destructive rejection codes. |
| Settled/durable | pass | Costs posted once; stand state survives tick/year. |
| Repeatable/economical | pass (source) | Second cycle works; guard paths fail safely. |

## Complete trace

| Attribute | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `plant_field`, `spray_field`, `apply_fertilizer`, tillage, `hire_contractor`, work-order actions | `tools/registry-work-orders.ts`, `registry-work-order-planting.ts`, `registry/machinery/hire-contractor.ts` | source-verified |
| Registration/availability | phase/domain/state predicates; `availableToolsForState` gates by cash, inventory, certification, external-labour policy | `tools/registry.ts:1054–1088` | source-verified |
| Handler | proposed work orders **bind or queue before seed consumption** (resolved); activation checks `checkMachineConfigure`/`headerCoversCrop` | `tools/registry-work-order-activation.ts:1422,1462`; prompt resolved note | source-verified |
| Engine mutation | completion → `applyCropWorkOrderCompletion` → `createCropStand`/`advanceCropStandTick`, soil seedbed state, disease stamps | `crop-completion.ts:1738,1896`; `crop-completion-harvest.ts:295–351` | source-verified |
| Scheduler/Night caller | queued orders resumed by scheduler with machine/operator binding and contractor fallback | `engine/scheduler/index.ts:2689`; `scheduler/carry-over.ts` | source-verified |
| Persisted state/invariants | stand, seedbed, spray stamps persist; invariants assert per tick | `invariants.ts:127`; `tick.ts:109–117` | source-verified |
| Observation/alert | seedbedPrepared/Quality, compaction, `rotationPathogenPressure`, spray-window alerts, enabling tools | `observability.ts:648–686`; `observe-alerts.ts` | source-verified |
| Ledger/NAV settlement | seed/fuel/chemicals/custom-work costs via `postLedgerEntry`; blocked work not paid-and-forgotten | `ledger.ts:150`; `registry-work-orders.ts:2526` | source-verified |
| Exact symbols | `checkMachineConfigure`, `headerCoversCrop`, `application-constraints.ts#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`, `crop-completion.ts#applyCropWorkOrderCompletion` | `machinery.ts:849,984`; `application-constraints.ts`; `crop-completion.ts:1738` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Prepared seedbed + 105,000 seeds/ac + 0.875 final stand affect realised yield | `dry_bean.json:33–39`; `crop-completion.ts:1025–1026,1027–1044` | source-verified | pass (resolved prior DB-02) |
| Correct depth/downforce and crop-scope header required | `machinery.ts#checkMachineConfigure:849`, `#headerCoversCrop:984`; `equipment.json:794–800` (grain header lists `dry_bean`) | source-verified | pass |
| Scouting + label-compliant fungicide window raises yield/grade | `pests.ts#CROP_SPRAY_WINDOWS`, `#cropSprayWindowAlert`; `crop-completion-harvest.ts:317–339` | source-verified | pass |
| Wet/frozen/untrafficable seedbed and calibration failures block safely | `soil.ts#isTrafficable:684`, `#soilTrafficabilityReason:466`; `registry-work-order-planting.ts:886,1840`; `registry/machinery-configure.ts:330–348` | source-verified | pass |
| Rotating away from sunflower reduces pathogen pressure (not only display) | `crop-quality.ts#rotationPathogenPressure:1722`; `crop-completion-harvest.ts:328–351` consumes it in settlement | source-verified | pass |

## Findings / resolved
- **Resolved since prior audit:** prior DB-02 (0.875 not applied to dry-bean yield) is fixed at `crop-completion.ts:1025–1026`; the canola-only block at `:1047–1050` is a distinct emergence baseline.
- No open findings at this stage.
