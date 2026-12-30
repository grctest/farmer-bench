# 09 — Interaction with the crop enterprise it serves

## Verdict

**Mostly functional (source-verified).** The spray-to-crop loop is real: a
completed spray writes residue/PHI/carryover/damage that agronomy and harvest
settlement read. Label gates, PHI, REI, plant-back and buffer are enforced from
state. Gaps: no crop requirement (PTS-60-02), pollinator gate coarse/free
(PTS-60-07), and the over/under-rate consequences are partly double-counted
(PTS-60-04).

## Evidence matrix

| Requirement | Source | Result | Evidence |
|---|---|---|---|
| Spray completion mutates field state | `crop-operations.ts#applySprayWorkOrderCore` | writes `sprayApplications`, `sprayRateByProduct`, `rei`, `plantBackUntil*`, `herbicideCarryover`, `sprayDamage`, `weedSeedbank`, beneficial removal | source-verified |
| Completion dispatcher | `scheduler/index.ts` → `applyCropWorkOrderCompletion` → `crop-completion.ts` `applySprayWorkOrder` → `applySprayWorkOrderCore` → `applyFieldOperationCompletion` | one chain | source-verified |
| Disease/pest pressure | `agronomy.ts#sprayEfficacyForField` → `recentTargetedSpray`/`fieldPestQuality`/`pestPressureComponents`/`profileForCropState` | completed spray suppresses only its own guild, inside susceptible stages | source-verified |
| Harvest settlement | `crop-completion-harvest.ts` `pestSettledValueFactor` / `pestSettlementEconomics` | pest pressure prices yield/value at harvest | source-verified |
| PHI | `application-constraints.ts#checkApplicationLabel` + `work-order-label-checks.ts` `BLOCKING_LABEL_REASONS` has `PHI` | blocks booking | source-verified |
| REI | same `REI` blocked; `reiEntryOutcome` at activation; `SAFETY_BLOCK` | blocks activation/entry | source-verified |
| Plant-back (state) | `sprayLegalContextWithBuffer` derives elapsed days from `plantBackApplied*`; `PLANT_BACK` blocking | caller hint cannot waive an active stamp | source-verified |
| Buffer | `distanceToSensitiveM` from nearest neighbour or `distanceToWaterM`; `BUFFER` blocking | live | source-verified |
| Crop/stage gates | `CROP_UNLABELED`, `STAGE_CUTOFF`, `STAGE_WINDOW` | standard books with violation; strict blocks; **bare field bypasses all** | source-verified (PTS-60-02) |
| Overdue over-application reaches crop outcome | `effectData.overapplyPct` → `sprayEfficacyForField` haircut; `appliedRateLPerAcre` uplift; `sprayDamage` | yes | source-verified |
| Pollinator notice changes outcome | `bloomWithoutNotice ? 0.9 : 1` in efficacy; `notifyPollinators` free | only a 10% efficacy nudge | source-verified (PTS-60-07) |
| Resistance | `fieldMoaResistance`, `subLabelRateOutcome`, `resistanceBump` | live | source-verified |
| Under-labelled/expired stock | `EXPIRED_STOCK` gate; `expiredStockOverride` + violation at completion | live | source-verified |
| Drift complaints | `applySprayDriftComplaints`, `sprayDriftDecision`, `sprayTicketDriftMultiplier` | live | source-verified |
| Chemical stock archive | `sprayEfficacyMultiplier` (shelf life + contamination) | live | source-verified |

## Trace

`spray_field` → `createSprayWorkOrder` (label gates via
`checkStandardSprayBlocks`) → `maybeActivateCropWorkOrder` → scheduler
advances the order. On completion `applyCropWorkOrderCompletion` matches
`effectData.kind === 'spray_field'` → `applySprayWorkOrder` → `applySprayWorkOrderCore`:
- consumes inventory at `rate × (1+overapply)`;
- posts `crop_protection`/`inventory` (shortfall → `accounts_payable`);
- writes `sprayDamage`, `herbicideCarryover`, `plantBackUntil*`, `rei`;
- `applySprayDriftComplaints` / stop-rule breach settlement.

Agronomy later calls `sprayEfficacyForField(state, fieldId, completedClock)`
(which reads the completed order's `overapplyPct`/`overlapPct` and the hygiene
efficacy), feeding `fieldPestQuality`; harvest settlement prices the resulting
pest pressure.

## Findings

- **PTS-60-02 (High)** — No crop stand required.
- **PTS-60-07 (Medium)** — Pollinator gate is global and free.
- **PTS-60-04 (Medium)** — Over-application cost double-counted (does not
  break the crop link, but misstates the economics).

## Regression scenarios

- Positive: spray on a flowering field at label rate with the label's PHI ->
  field gains `sprayApplications`, `herbicideCarryover`, `plantBackUntil`, and
  the target pest guild's pressure is suppressed while yield risk falls.
- Negative: spray inside an active plant-back window → `LABEL_VIOLATION`
  (`PLANT_BACK`), no inventory, cash, residue or field mutation.

