# Stage 6 — Label gates

One application end to end: product, rate, zones, setup, operator and ticket terms through
rate/crop/stage/drift/buffer/wind/REI/PHI/plant-back/resistance, blocking reasons, priced
violations, inventory reservation, activation, completion and contamination; then the
harvest and sale outlets that must enforce the resulting PHI/residue/quality gates.

Evidence basis: seed: none drawn (source-only audit; no dispatcher probe authorized) · rulesetId: realism_v1 · opening scenario: standard · horizon: 365 days (1,460 ticks)

## Surface traced

| Element | Public tool/action and exact schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Spray booking | `spray_field`; required alternatives `field_id`/`fieldId`, `product_id`/`productId`, `rate_l_ac`/`rateLPerAc`; optional zones, setup (`nozzleId`, `pressurePsi`, `boomHeightM`, `waterVolumeLPerAc`, `tankMixIds`), `operator`, ticket terms, `uncleanOverride`, `machineId`/`implementId` | `order 15`, `field_work`, `M/A/E`; phase-gated entry | `fieldWorkToolEntries` spray invoke → `createSprayWorkOrder` | validates product is crop protection priced per L and rate > 0; drift pre-decision; `sprayThresholdBlock`; label-rate ceiling; duplicate-spray refusal; changeover; zone scope; ticket; setup bounds; tank-mix conflict; inventory reservation; expired stock; label blocks; violation recording; work order + activation | booking (agent action) | work order appended with `WorkOrderEffectData {kind:'spray_field', productId, rateLPerAcre, ...}` | `warnings[]`, `standingMultiplier`, `pollinatorNoticeActive`, block lists | inventory not yet consumed | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` | source-verified |
| Rate ceiling | same | same | `labelRateExceeded(rateLPerAcre, label.maxRateLPerAcre)` | refuses `LABEL_RATE_EXCEEDED` before booking | booking | none written | code + enabling tool | none | `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` | source-verified |
| Stage / crop / wind / drift / rainfast / temperature / RUP / annual rate / buffer / PHI / REI / plant-back | same | same | `checkApplicationLabel` (first refusal) and `applicationViolationReasons` (full scan) inside `applySprayLabelChecks`/`checkZoneSprayBlocks` | pure evaluation over `ApplicationConditions` | booking and activation | none | reasons mapped to warnings/violations | none | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `#applicationViolationReasons`, `#CROP_STAGE_LADDER`, `#stageAllowed`, `#DRIFT_MIN_WIND_MPH`, `#bufferMet`, `#reiUntilTickFromHours`, `#resistanceFactorAfterSpray`, `#RESISTANCE_SAME_MODE_TRIP` | source-verified |
| Blocking taxonomy | same | same | `BLOCKING_LABEL_REASONS` = {PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED}; `STRICT_BLOCKING_LABEL_REASONS` adds {STAGE_CUTOFF, POLLINATOR, MAX_RATE, ANNUAL_RATE, RUP_UNCERTIFIED, WIND_SPEED, DRIFT_OFF_TARGET, RAINFAST, INVERSION}; `isBlockingLabelReason(reason, strict)` | refusal with `LABEL_VIOLATION` and `blocks[]` | booking and activation | none | block rows | none | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `#checkZoneSprayBlocks`, `#checkStandardSprayBlocks`, `#BLOCKING_LABEL_REASONS`, `#STRICT_BLOCKING_LABEL_REASONS`, `#isBlockingLabelReason`, `#strictLabelPolicy` | source-verified |
| Published policy | `sprayLabelPolicy()` readout in field-work and field status | read-only | `sprayLabelPolicy(mode='standard')` | classifies reasons into hard-blocked/price-only | none | none | published `sprayLabelPolicy: {mode:'standard', ...}` | none | `src/farmbench/engine/application-constraints.ts#sprayLabelPolicy`, `#COMPLIANCE_CRITICAL_LABEL_REASONS`, `#STRICT_POLICY_LABEL_REASONS` | source-verified |
| Resistance | booking gate and completion | same | `sprayResistanceDecision`; `resistanceStampAfterPass`; `crossFieldResistanceUplift` | blocks at resistance ≥ 0.9; stamps per-field same-mode accrual and shared-machine carrier | booking; weed completion | `field.weedResistance`, bounded 0..1 by `assertFieldChemicalState` | `weedRisk.alerts` | none | `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`; `src/farmbench/engine/crop-operations.ts#weedResistanceForOrder` | source-verified |
| Activation | `activate_work_order` | scheduler tool | `activateOperationWorkOrder` | re-checks label blocks with `sprayLegalContextWithBuffer`, machine capability, operator certification/PPE, REI override, capacity | activation | binds machine/operator; order status | `withActivationView` | fuel/wear at dispatch | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Completion | scheduler → `applyCropWorkOrderCompletion` → `applySprayWorkOrder` | scheduler dispatch | `applySprayWorkOrderCore` then residue/contamination writes | consumes inventory litres, posts ledger, writes REI, plant-back, carryover, spray damage, seedbank; drift complaints; stop breaches; contamination; residue | scheduler completion | `field.rei`, `plantBack*`, `herbicideCarryover`, `sprayRateByProduct`, `sprayApplications`, `weedSeedbank`, `sprayDamage`; machine residue | notices, complaints | balanced ledger; standing multiplier | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `#applySprayWorkOrderCore` | source-verified |
| Inventory reservation | booking | same | `reservedInventoryQuantity(state, effect.kind==='spray_field' ? rate : null)` sums `acres × rate` over non-terminal orders | refuses/queues when requested + reserved > available | booking | none persisted | `availableL`, `reservedL`, `missingL` | none | `src/farmbench/tools/registry-work-orders.ts#reservedInventoryQuantity` | source-verified |
| Inventory shortfall at completion | completion | n/a | `applySprayWorkOrderCore` takes `min(lot.quantity, remaining)` and never checks the remainder | applies full spray effect even when inventory was short | completion | inventory reduced by what existed | none | posts only the value actually removed | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (lines 910–942) | source-verified |
| Annual cumulative rate | booking | same | `field.sprayRateByProduct[productId]` accumulates on every completed pass | compared to `annualMaxRateLPerAcre` | booking | field map **never reset**, not even at the year boundary | label reason `ANNUAL_RATE` | none | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (lines 1121–1125) | source-verified |
| Whole-field vs zoned | same | same | `checkZoneSprayBlocks` per target zone with `plot?.sprayRateByProduct`; the crop stage is always the field stand | zone annual rates differ; stage does not | booking | `zoneSpray` map | per-zone blocks | none | `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks` | source-verified |
| Harvest PHI | `harvest_field` completion | harvest entry | `applyHarvestCompletion` scans completed spray orders, `daysSince < label.phiDays` | sets `phiViolated`; lot graded sample; `recordViolation({kind:'spray_label'})` | completion | lot grade and field violation | notice only for combine settings | sample-grade dockage | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (lines 861–885, 1446, 1751–1789) | source-verified |
| Sale residue/hold gates | `sell_spot`, `sell_product`, `sell_direct`, `donate`, insurance, collateral | market/community/insurance tools | `lotConsumptionBlock` / `sharedOutletLotBlock` | refuses held/residue-failed/untraceable lots at those outlets; **`settle_elevator` does not call it** (SHF-06) | sale | reads lot holds and persisted residue test | block code + enabling tool | refuses cash | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#sharedOutletLotBlock` | source-verified |
| Sprayer residue refusal at outlets | none | none | none | `sprayResidueRefusal` is defined but never called | none | none | none | none | `src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal`, `#RESIDUE_REFUSAL` | source-verified |

## Behaviour verified against the brief

- **Rate/crop/stage/drift/buffer/wind/REI/PHI/plant-back/resistance checks** are all evaluated
  in one place, and the label table is a single engine authority. Wind, temperature and
  rainfast come from the day's field weather (daily max/min, precipitation), not the
  application hour, and `hoursSinceRain` is 48 whenever it did not rain today.
- **Specific blocking reasons** exist, but `STAGE_WINDOW` is in neither blocking set and has no
  violation mapping, so a `fungicide-blight` pass outside its stage window books silently
  (SHF-26).
- **Priced violations** are recorded by `applySprayLabelChecks`, but under the default strict
  policy almost every priced reason is instead blocked earlier, so the priced path is mostly
  unreachable (SHF-10).
- **Strict policy default:** `strictLabelPolicy` returns `true` when nothing is configured;
  `state.runConfig.labelPolicy` is never written anywhere, and `sprayLabelPolicy()` publishes
  `mode: 'standard'`. A caller cannot relax it: `strict: false` is ignored.
- **Buffer gate:** `bufferMRequired`/`zoneBufferM`/`requiredBufferM` replace the label buffer
  instead of raising it, so a caller can pass 0 and disable the `BUFFER` block (SHF-11).
- **PHI at harvest** is priced (sample grade + violation), not blocked; the spray-tool
  description promises PHI is a hard gate at booking, which it is when a harvest order exists.
- **Residue refusal at outlets** is dead. `lotGradeHoldQuarantineBlock` and the food-safety
  residue test gate lot sales, but sprayer contamination is never stamped on a lot, so
  `RESIDUE_REFUSAL` never fires (SHF-05).
- **Elevator parity:** `settle_elevator` checks moisture, graded-lot shelf life, lien and buyer
  standing, but not `lotConsumptionBlock`, so a residue-held or unsound lot can be hauled and
  settled at the elevator (SHF-06).

## Gate assessment

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Partial | `spray_field` exposes required args; `manage_sprayer` does not expose most of its own (SHF-21). |
| Reachable | Pass | The opening fleet carries `sprayer_pull_60ft`; spray is reachable once a crop stand exists. |
| Executed | Pass | Booking, activation and completion all run real handlers; inventory, ledger and field writes occur. |
| Effective | Partial | Most label constraints price or block, but the buffer gate is caller-relaxable, the annual cap never resets and residue never reaches a sale. |
| Observable and recoverable | Partial | Blocking reasons and warnings are returned; the strict/default mismatch is not disclosed; PHI/plant-back are only in `labelGateInputs`. |
| Settled and durable | Partial | Ledger and REI settle; `sprayRateByProduct` and plant-back stamps do not reset across years. |
| Repeatable and economical | Not verified | A second pass is possible, but no fixed-seed 365-day persona run was authorized. |

## Findings touching this stage

- **SHF-05 (High)** dead `sprayResidueRefusal`.
- **SHF-06 (High)** elevator settlement skips the shared hold gate.
- **SHF-10 (High)** strict hidden default and two disagreeing taxonomies.
- **SHF-11 (High)** caller can zero the buffer requirement.
- **SHF-13 (Medium)** rejected bookings commit violations.
- **SHF-20 (Medium)** silent inventory shortfall and a never-resetting annual cap.
- **SHF-22 (Medium)** `QUEUED` inventory shortfall persists no order.
- **SHF-26 (Low)** `STAGE_WINDOW` silently ignored.
