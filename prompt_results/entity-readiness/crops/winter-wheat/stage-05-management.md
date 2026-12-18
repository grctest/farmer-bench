# Stage 5 — Management practices: best and worst

**Verdict: Partially functional** (High finding WW-02). Evidence class: `source-verified`.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Prepared autumn seedbed, 1.35M seeds/ac, 0.85 stand, depth/downforce, 308 L/ha advisory | `winter_wheat.json#planting`; `engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`, `#SEEDEBED_ESTABLISHMENT_BONUS_PCT`; `tools/registry-work-order-planting.ts:1764-1772` `seedRateAdvisory` (advisoryOnly) | source-verified |
| Scouting before spraying, label/PHI/REI compliance | `engine/application-constraints.ts#weedStageFromSeedbank`, `sprayResistanceDecision`; `tools/work-order-label-checks.ts#applySprayLabelChecks`; `engine/crop-interventions.ts#reiEntryOutcome` | source-verified |
| Fungicide at Feekes 10.5.1 changes grade/value (advertised) | `tools/registry/observability.ts:1945-1947` `wheatNote`; `engine/crop-quality.ts#fusariumTimingAdjustment`; `engine/crop-completion.ts#fungicideSprayedAtHead` | source-verified |
| **Feekes spray gate is anchored to planting year, so winter wheat cannot earn it** | `engine/crop-completion-harvest.ts:1129-1131` vs `:191`; `engine/crop-completion.ts#HEAD_SPRAY_WINDOW_DAYS:1289` → WW-02 | source-verified |
| Wet/frozen seedbed, untrafficable field, out-of-calibration planter/sprayer, wrong header handled | `engine/soil.ts#isTrafficable`; `engine/work-windows.ts#workWindowGate`; `engine/crop-interventions.ts#sprayCoverageEfficacy`; `engine/sprayer-hygiene.ts#sprayEfficacyMultiplier`; `tools/registry-work-order-harvest.ts:399-496` header gates | source-verified |
| No-till field refuses a `till` order | `engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS/#tillageConflictReason`; `tools/registry-work-orders.ts:974` | source-verified |
| Blocked work remains recoverable (queue / activation path) | `tools/registry-work-orders.ts#maybeActivateCropWorkOrder` (`QUEUED`, `activate_work_order`), `tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Mulch/no-till residue credit reaches state | `engine/timing-curves.ts#MULCH_BONUS_CROPS:1142`; `engine/crop-completion.ts:999` | source-verified |

## Complete trace

- **Public tool / action + schema:** `plant_field`, `spray_field`, `fertilise_field`, `harvest_field`, `till_field`, `variable_rate_apply` (field_work); `activate_work_order`, `pause/resume/cancel_work_order` (scheduler); `scout_field`, `manage_work_windows`, `check_machine_configure`/`configure_machine`.
- **Registration / availability:** `tools/registry/field-work.ts#fieldWorkToolEntries`, `tools/registry/scheduler.ts#schedulerToolEntries`, `tools/registry/machinery-configure.ts`, `tools/registry/work-windows.ts#workWindowToolEntries`; gated by `tools/registry.ts#availableToolsForState`.
- **Handler:** `tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `tools/registry-work-order-harvest.ts#createHarvestWorkOrder`, `tools/registry-work-orders.ts#maybeActivateCropWorkOrder`; `tools/work-order-label-checks.ts#applySprayLabelChecks`; `engine/crop-interventions.ts` grades seedbed/sprays.
- **Engine mutation:** `engine/crop-operations.ts#applyFieldOperationCompletion`, `#applyFertilizerWorkOrder`, `#applySprayWorkOrder`; `engine/crop-completion.ts#applyPlantCompletion` persists stand population/fitness/variety; spray records persisted as completed work orders with `growthStageAtApplication`.
- **Scheduler / Night caller:** `engine/scheduler/work-orders.ts#createWorkOrder`, `engine/scheduler/carry-over.ts`; work orders bind machine/operator capacity (`engine/machinery-system.ts`, `engine/labor-system.ts`); Night closes progress and charges.
- **Persisted state / invariants:** `state.workOrders` with `effectData`; machine condition/odometer; spray resistance stamps; `engine/state/invariants.ts` bounds orders and stamps.
- **Observation / alert:** `get_field_status` shows stand population/stage/vernalization and next enabling tool; `cropSprayWindowAlert` (`engine/observe-alerts.ts:1444`) fires only inside the open Fusarium window; work-window codes (`WORK_WINDOW_CLOSED`) with enabling tools.
- **Ledger / NAV settlement:** seed/chemical/fuel/labour posted per order id (`postLedgerEntry`, idempotent by order id); charging a no-till `till` is refused before posting.
- **Exact symbols:** as in matrix; all `source-verified`.

## Findings

- **WW-02 (High):** the Feekes 10.5.1 head-spray gate is mis-anchored to `stand.plantingYear` while sprays use absolute day ordinals; a correctly timed winter-wheat spring spray can never satisfy `fungicideSprayedAtHead`, so the advertised Fusarium protection is dead. Exact fix and regressions in `findings-and-fixes.md`.
- The remaining practice gates (seedbed, calibration, header, scouting, REI, no-till refusal, queue recovery) are implemented and source-verified.

## Resolved since prior audit

- "Fungicide timing cannot be replaced by a calendar spray" is structurally true (`fungicideSprayedAtHead` checks stage + window), but for winter wheat the gate is over-constrained by the year anchoring — now WW-02 rather than resolved.
