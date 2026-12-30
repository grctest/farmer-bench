# Stage 6 — Quality of service and enabling-tool gates

Status: **partially functional**. The booked `spray_field` path applies the label, PHI/REI, certification, drift and pollinator machinery; a hired crew does not waive them. The immediate contractor path runs the label/PHI/REI subset but bypasses several outer `spray_field` gates and the certified-operator requirement (F1); no humidity/leaf-wetness gate exists (F8).

## Evidence matrix

| Gate | Where enforced on the `spray_field` path | Class |
|---|---|---|
| Work window | `field-work.ts` spray entry calls `workWindowBlock(state, fieldId, 'spray')` before anything else | source-verified |
| Drift (blocking) | `sprayDriftDecision(driftComplaintRisk(...))` blocks with `PRECONDITION_FAILED` / `DRIFT_RISK_EXCEEDED` when risk > 0.25; `enablingTool: 'get_drift_risk'` | source-verified |
| Scouting threshold | `sprayThresholdBlock(state, fieldId, productId)` refuses below-threshold/extreme-resistance bookings (`enablingTool: 'scout_field'`) | source-verified |
| Max label rate | `labelRateExceeded(rateLPerAcre, label.maxRateLPerAcre)` → `LABEL_RATE_EXCEEDED` | source-verified |
| Duplicate pass | `duplicateSprayForField(...)` → `DUPLICATE_SPRAY` | source-verified |
| PHI / REI / plant-back / buffer | `checkStandardSprayBlocks` → `checkZoneSprayBlocks`: hard blocks are `PHI`, `REI`, `PLANT_BACK`, `BUFFER`, `CROP_UNLABELED` (`BLOCKING_LABEL_REASONS`) | source-verified |
| Stage cutoff / annual rate / RUP certification | `STRICT_BLOCKING_LABEL_REASONS` adds `STAGE_CUTOFF`, `POLLINATOR`, `MAX_RATE`, `ANNUAL_RATE`, `RUP_UNCERTIFIED`, `WIND_SPEED`, `DRIFT_OFF_TARGET`, `RAINFAST`, `INVERSION`; only strict policy turns them into blocks; standard policy records violations/prices them | source-verified |
| Applicator certification | Scheduler `operatorQualifiedForOperation(..., 'spray')` requires both `sprayer_applicator` and `wps_handler` certifications and the `spray_hand` specialty (or the earned spray certs satisfying the specialty mapping). Owner `W-owner` is exempt from the certification gate | source-verified |
| Sprayer calibration | `applySprayWorkOrderCore` applies an overdue calibration over-apply rate when a bound sprayer is found; calibration is a priced consequence, not a create-time block | source-verified |
| Wind / in-field label weather | `sprayDecisionWeather` feeds `windMph`, `inversion`, `hoursSinceRain`, `temperatureF` into `applicationViolationReasons`; standard policy records, strict blocks | source-verified |
| Humidity / leaf-wetness | Not a spray gate. `ApplicationConditions` has no humidity/leaf-wetness field; `leafWetnessHours` feeds the disease model only → F8 | source-verified |
| Pollinator / bee hazard | `checkZoneSprayBlocks` sets `bloomActive`/`coloniesForaging` and emits `POLLINATOR`; standard policy prices + cuts efficacy, strict blocks. `bloomWithoutNotice` reduces efficacy when a flowering crop has foraging hives and no active notice | source-verified |
| Neighbour notification / drift complaints | `applySprayDriftComplaints` charges downwind sensitive neighbours and records complaints after application; the pre-spray drift decision is the blocking gate | source-verified |
| Duplicate / quality block | `sprayThresholdBlock` and `duplicateSprayForField` refuse; `applySprayWorkOrderCore` applies streak/coverage/dose/drift efficacy factors | source-verified |
| Hire does not waive gates | Booked path: only a completed `spray_field` with matching bookingId settles, so the same `spray_field` gates apply. Immediate path: partial (F1) | source-verified |
| Caller quality/target bypass | Label table is engine-side (`CROP_PROTECTION_LABELS`); caller growth stage is validated against the stand; caller timing overrides cannot waive active persisted stamps; `strict` only strengthens | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `spray_field` (`phase: 'M/A/E'`): `field_id`, `product_id`, `rate_l_ac`, optional `booking_id`, `operator_id`, `machine_id`, setup (`nozzleId`, `pressurePsi`, `boomHeightM`, `waterVolumeLPerAc`, `tankMixIds`), ticket (`bufferM`, `stopRule`, `rateCardId`, `readBack`), `strict`/`strictLabelMode`, `expiredStockOverride`, `uncleanOverride`, zone scope. |
| Registration / availability predicate | `field_work` entry order 15, M/A/E, no external-labour dependency. |
| Handler | `field-work.ts` spray entry: `workWindowBlock` → drift decision → `sprayThresholdBlock` → `labelRateExceeded` → `duplicateSprayForField` → `createSprayWorkOrder` → `withRecordedSprayMode`. |
| Engine mutation | `createSprayWorkOrder` resolves product/catalog, zone acres, ticket/setup limits, inventory and label checks; scheduler completion calls `applySprayWorkOrder`, mutating field rate/REI/plant-back/carryover/seedbank/damage. |
| Scheduler / Night caller | `createSchedulerSystem` binds/advances the order; completion applies the spray; `recordCompletedWorkOrder` marks completion. |
| Persisted state & invariants | `field.sprayRateByProduct`, `sprayRateYearIndex`, `rei`, `plantBack*`, `herbicideCarryover`, `weedSeedbank`, `sprayDamage`, `sprayApplications`; `workOrders` completion; `violations`; sprayer hygiene/residue. |
| Observation / alert | `spray_field` description exposes gate semantics; `get_spray_stop_status`; `buildObservation` strict label readout; `contractor.bookings[].enablingApplied`. |
| Ledger / NAV settlement | Chemical inventory consumed and posted to `crop_protection`/`inventory` (and `accounts_payable` on shortfall); contractor fee charged separately at Night. |
| Exact source symbols | `tools/registry/field-work.ts` (`spray_field`); `tools/registry-work-orders.ts#createSprayWorkOrder`; `tools/work-order-label-checks.ts#checkStandardSprayBlocks`, `#checkZoneSprayBlocks`, `#applySprayLabelChecks`, `#applicatorCertifiedFor`, `#BLOCKING_LABEL_REASONS`, `#STRICT_BLOCKING_LABEL_REASONS`; `engine/application-constraints.ts#checkApplicationLabel`, `#ApplicationConditions`, `#labelRateExceeded`, `#duplicateSprayForField`; `engine/community.ts#driftComplaintRisk`; `engine/application-constraints.ts#sprayDriftDecision`; `engine/crop-operations.ts#applySprayWorkOrder` (`#applySprayWorkOrderCore`); `engine/scheduler/index.ts#operatorQualifiedForOperation`; `engine/coop-system.ts#boundSprayApplication`. |
| Evidence class | source-verified |

## Immediate-path gap (F1) — exact deltas vs `spray_field`

The immediate `hire_contractor service:spraying` branch with a `productId` and positive `rateLPerAcre` runs `sprayLegalContextWithBuffer`, `checkStandardSprayBlocks`, `sprayPPEStocked`, `applySprayLabelChecks` and `applySprayWorkOrder` (with a synthetic `machineId: 'CONTRACTOR'` order). So **PHI, REI, plant-back, buffer and unlabeled-crop hard blocks do run**, and standard/strict label violations are recorded. What it omits relative to `spray_field`:

- `workWindowBlock` (smoke/lightning/outdoor gate)
- `sprayDriftDecision(driftComplaintRisk(...))` (blocking drift hold)
- `sprayThresholdBlock` (scouting threshold / resistance refusal)
- `labelRateExceeded` (hard max-label-rate refusal)
- `duplicateSprayForField` (same-day duplicate-product refusal)
- A hard certified-operator requirement: the handler picks an existing certified worker if one exists, otherwise passes an empty id and uses `operatorId: 'CONTRACTOR'`. In standard policy `RUP_UNCERTIFIED` is priced rather than blocked; `operatorQualifiedForOperation` (the scheduler's certification/specialty gate) is never called.
- Calibration and wear: the synthetic order uses `machineId: 'CONTRACTOR'`, so no owned-sprayer calibration over-apply is applied and no owned machine wears or fuels. The fee is charged at the locked rate.

## Other notes

- `spray_field` strict mode is opt-in through `labelPolicy`/run config or the `strict` argument; the authoritative rule is that a hire never waives a gate that `spray_field` would enforce.
- Humidity and leaf-wetness are not application gates; `leafWetnessHours` is a disease-pressure input, not an `ApplicationConditions` field (F8).
- `buildObservation` exposes `strict: true` in its label readout, and the rejection code `ENABLING_TOOL_REQUIRED` maps to `spray_field` in `observe-alerts.ts#NOTICE_TOOL_BY_CODE`.
