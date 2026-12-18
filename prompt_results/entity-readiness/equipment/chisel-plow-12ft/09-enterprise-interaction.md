# Stage 9 — Interaction with the crop enterprise (`till` → field)

**Stage verdict: Partially functional.** Evidence: source-verified; no runtime probe.

## Claim under test

Trace a `till` work order through `applyFieldOperationCompletion` into persisted residue, compaction and seedbed state; clearing a failed stand must actually remove it and permit a replant; a no-till field must refuse the `till` order rather than silently accepting it; residue credit/loss reaches field history; a condition-60 plow changes soil more slowly than one at 90. A tillage counter with no soil or stand consequence would be a core-loop finding — none was found.

## Evidence matrix

| Gate | Evidence | Source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `createOperationWorkOrder('till')`, `set_tillage_system`, `terminate_cover`, failed-stand clearing through normal till booking | `tools/registry-work-orders.ts#createOperationWorkOrder`, `tools/registry/field-work.ts` L1702 | source-verified | Pass |
| Reachable | No-till refusal at booking: `TILLAGE_SYSTEM_CONFLICT` with reason from `tillageConflictReason` | `registry-work-orders.ts` L967–977; `engine/tillage-policy.ts#tillageSystemForbids` | source-verified | Pass |
| Executed | `applyFieldOperationCompletion` till branch writes residue, weed seedbank, phosphorus stratification, compaction, deepCompaction, rootingDepthCm, seedbed and lime status | `crop-operations.ts` L1833–2039 | source-verified | Pass |
| Effective | Failed stand is removed: `const { cropStand: _removed, ...cleared } = field;` then residue × retention × 0.6; plow obligation cleared on `plowRequiredNext`; condition factor scales residue/compaction retention | `crop-operations.ts` L1879–1904, L1972–2016 | source-verified | Pass |
| Observable | Field observation publishes residue, compaction, seedbed, tillage system, trafficability and replant advice (`get_replant_advice`) | `engine/observe.ts#FieldObservation`, `engine/observe-alerts.ts` L1302–1334 | source-verified | Pass |
| Settled | Residue/compaction persist on `FieldState` across ticks and the year boundary; `seedbedYearIndex` prevents stale labels earning establishment bonus | `crop-operations.ts` L1906–1913; `engine/crop-interventions.ts#SEEDEBED_ESTABLISHMENT_BONUS_PCT` | source-verified | Pass |
| Repeatable / guard | **No-till gate is checked only at booking, not at activation/dispatch/completion** — switching a field to no-till after a till order is booked still lets the pass settle full soil effects | `registry-work-orders.ts` L967 only; no `tillageSystemForbids` in `machine-capability.ts`, `work-order-activation.ts` or `crop-operations.ts#applyFieldOperationCompletion` | source-verified | **Fail (Medium)** |

## Complete trace

- **Public tool / action + schema:** `createOperationWorkOrder` with `operation: 'till'` and optional validated till settings; `set_tillage_system` (`tools/registry/field-work.ts` L1702); `plant_field` for the replant after clearing.
- **Registration / availability predicate:** booking refuses `operation === 'till' && tillageSystemForbids(field, 'till')`; contractor/custom-hire till bookings apply the same gate (`hire-contractor.ts` L306, `coop-system.ts` L1251).
- **Handler:** `applyFieldOperationCompletion` L1596+; non-crop till branch L1833–2039.
- **Engine mutation:** `residueKgHa × residueRetention`, `weedSeedbank × weedMultiplier`, `phosphorusStratification × phosphorusRetention`, `compaction = min(1, relieved + uplift)` where relieved = `wetBase × (compactionRetention/depthFactor) × policy.compactionFactor`, `deepCompaction`, `rootingDepthCm`, `lastTillageYearIndex/Day`, seedbed stamp and lime incorporation.
- **Scheduler / Night caller:** scheduler dispatches the order and calls the completion hook; till is one of `ZONE_COMMITTABLE_OPS` so zone commits scale effects by acreage fraction (`scheduler/zone-commit.ts`).
- **Persisted state / invariants:** `FieldState` residue/compaction/seedbed/cropStand/plowRequiredNext; `assertStateInvariants` validates field/soil structure.
- **Observation / alert:** `get_field_status`, `get_replant_advice`, `get_observation` opportunities; failed stand and plow duty notices.
- **Ledger / NAV:** residue NAV credit/loss reaches `environmentalQualityBreakdown` (`scoring.ts#RESIDUE_NAV_PASS_CREDIT_CENTS` +100 / fail write-down −500, cap 10,000); no cash mint from a till pass.
- **Exact source symbols:** `crop-operations.ts#applyFieldOperationCompletion`, `#tillPassQuality`, `#machinePhysicsForOrder`, `#compactionAfterPass`; `engine/tillage-policy.ts#tillagePolicyFor`, `#TILLAGE_FORBIDDEN_OPERATIONS`, `#tillageConflictReason`; `registry-work-orders.ts#planTillEffect`.

## Source-derived arithmetic

Condition 60 implement → `machineWorkRateFactor = 0.8667`; condition 90 → 1.0. Residue retention = clamp(policy.residueRetention + (1−cf)×(1−policy.residueRetention)×0.5 − seedbedQuality×0.1); compaction retention = min(1, 0.7 − seedbedQuality×0.15 + (1−cf)×0.15). A worn plow retains more residue/compaction and produces a lower seedbed, so it demonstrably changes soil more slowly. Failed-stand clearing multiplies residue by an extra 0.6 and removes `cropStand` entirely, permitting a replant. All source-verified arithmetic from current code.

## Findings

One **Medium** open finding: CH-NOTILL-TIMING — the no-till refusal is enforced only in `createOperationWorkOrder` (L967). `activateOperationWorkOrder`, `machineCapabilityVerdict` and `applyFieldOperationCompletion` do not re-check `tillageSystemForbids`, so a field switched to no-till after booking still receives a fully settled till pass. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
