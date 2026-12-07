# Stage 05 - Management practices: best and worst (potato)

**Stage question:** Do the potato-specific planter and harvester really gate the work, do interventions change persisted state, and is blocked work recoverable rather than paid and forgotten?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `plant_field`, `spray_field`, `harvest_field`, order tools. |
| Reachable | Pass | source-verified | Requires capable machine bound at activation. |
| Executed | Pass | source-verified | Work orders bind resources; scheduler runs. |
| Effective | Pass | source-verified | Persisted crop/soil state changes. |
| Observable & recoverable | Pass | source-verified | Paused orders can be resumed/cancelled; sunk cost reported. |
| Settled & durable | Pass | source-verified | Effect data keyed by order id. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Crop-scoped planter | `equipment.json:837-862` `potato_planter_4row`, `crop_scope:["potato"]`, capability `plant` | source-verified | confirmed |
| Crop-scoped harvester | `equipment.json:864-893` `potato_harvester_2row`, `crop_scope:["potato"]`, capability `harvest` | source-verified | confirmed |
| Scope enforced | `src/farmbench/engine/machinery.ts:967` `headerCoversCrop` used `registry-work-order-activation.ts:1442` and `registry-work-order-harvest.ts:424,806` | source-verified | confirmed |
| Generic implement fails gate | `registry-work-order-activation.ts:1239` `(entry.crop_scope ?? []).includes(cropId)` | source-verified | confirmed |
| Interventions priced | `crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`, `#sprayCoverageEfficacy`, `#reiEntryOutcome` | source-verified | confirmed |
| Blocked work recoverable | `scheduler/carry-over.ts#autoResumeDecision` reports sink cost and code; auto-cancel thresholds | source-verified | confirmed |
| Duplicate settlement prevented | effect union keyed by order id; `crop-operations.ts` posting keyed by order id | source-verified | confirmed |

## End-to-end trace

1. **Tool** - `plant_field` / `harvest_field` / `spray_field`.
2. **Schema** - machine selection + crop.
3. **Handler** - `registry-work-order-planting.ts#createPlantingWorkOrder`, `registry-work-order-harvest.ts#createHarvestWorkOrder`.
4. **Engine mutation** - `crop-completion.ts#applyCropWorkOrderCompletion`, `crop-completion-harvest.ts` harvest apply.
5. **Scheduler/Night** - `activateOperationWorkOrder` re-derives capacity and checks machine capability.
6. **Observation** - `get_work_orders`, notices for paused orders.
7. **Ledger/NAV** - fuel/wear/labour post on completion.
8. **Invariants** - machine/field seams validated.

## Source-verified specifics

- A non-scoped potato digger still incurs extra bruise in grading (`harvest.ts:876`), so using the wrong machine is penalised even if the order runs.
- Depth is crop-aware: potato optimal depth 4 in with 0.12/in loss (`timing-curves.ts:770-773`).
- Down-force is priced only at establishment (`crop-interventions.ts#downForceEstablishmentFactor`), floored at 0.85.

## Gaps

- No runtime probe confirms the crop-scope rejection actually fires.
- "Planter out of calibration / sprayer out of calibration" is represented through seed-population plausibility and `sprayCoverageEfficacy`, not a dedicated calibration dial; this is a modelled approximation, not a missing gate.
