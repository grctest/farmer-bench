# Stage 5 — Settlement and recurrence

Evidence class: `source-verified`.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | PASS | settlement is internal to the `irrigate_field` completion path; no extra tool needed | source-verified |
| Reachable | PASS | `applyCropWorkOrderCompletion` dispatches `irrigate_field` → `applyIrrigateCompletion` | source-verified |
| Executed | PASS | once-only completion, burst/no-right re-checks, ledger posted from state-derived values | source-verified |
| Effective | PARTIAL | water + energy post and persist; the economic value of the probe itself is ~0 (SENS-01) | source-verified |
| Observable | PASS | notices for clamp/over-application/pivot uniformity/caller-input ignored; irrigation events persisted | source-verified |
| Settled and durable | PASS | soil water, VRI zone settlement, right usage, bounded event log, ledger, NAV | source-verified |
| Repeatable and economical | PASS (technical) / FAIL (economic) | second pass recomputes from persisted water; probe return is negative | source-verified |

## Trace

- **Completion dispatch** — `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts:1775`) routes `effectData.kind === 'irrigate_field'` to `applyIrrigateCompletion` (`src/farmbench/engine/water-rights.ts:1726`).
- **Physical re-check** — the completion re-runs the burst gate (`applyBurstFromField`) and refuses to settle with a `NOTICE-PIPE-BURST-GATE` when blocked; `ensureFieldWater` finds the right; a missing/expired right fails the order with `NO_WATER_RIGHT` / `WATER_RIGHT_EXPIRED` and `enablingTool: 'buy_water_right'`.
- **Depth clamping** — `appliedMm = max(0, min(effect.mm, remainingRightMm, remainingCapacityMm))`. A capacity clamp emits `IRRIGATION_CAPACITY_CLAMPED` (requested vs deliverable); an over-allocation (`effect.mm > remainingRightMm`) records an `irrigation_allocation` violation even when clamped to zero.
- **Per-zone settlement** — `settleVariableIrrigation(field, appliedMm)` (`src/farmbench/engine/variable-irrigation.ts:101`) returns `VriZoneSettlement[]` from `field.managementZones`/`field.zones` and `variableIrrigationZoneFactors`; the field-level effective mm is the acreage-weighted mean of zone effective mm. With no zones it returns `[]` and settlement falls back to `variableIrrigationFactor(field)`.
- **Stage, uniformity, setback** — `irrigationStageWeight(cropId, stage)` (persisted stage wins; caller fills a gap), `pivotUniformityFactor` + `walkPivotInspection`, `fieldWaterSetbackCheck` → `deliveryFactor`.
- **Persisted state** — `field.soil.waterMm` becomes `min(fieldCapacityMm, waterMm + effectiveMm)`; `field.vriSettlement` and matching `field.zones[].soilWaterMm` written via `withIrrigationSettlement`; `water.rights[].usedMl += volumeMl`; `water.irrigationEvents` appended and bounded to `MAX_IRRIGATION_EVENTS`; `lastIrrigationYearIndex/Day` stamped; `finance.cashCents` reduced by the posted cost.
- **Ledger** — one `postLedgerEntry` per completion: debit `utilities`, credit `cash`, for `costCents = irrigationEnergyCostCents(...)`; if `costCents <= 0` no ledger entry is written. The ledger post is not idempotent by key, but completion runs once per order; the failure helper (`failIrrigationOrder`) prevents re-running a failed order and stamps `settlementFailedReason`.
- **NAV and invariants** — water usage feeds `waterRightCapitalCents`/remaining allocation; the sensor residual is counted once in `computeNav` (`sensorCapitalCents`, `src/farmbench/engine/scoring.ts:389`, called at `:915-917`); sensor and water state are validated by the sensing/water invariant block (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts`); the cash invariant expects the ledger-derived cash balance, and `finance.cashCents` is updated from the same cost.
- **Recurrence and the year boundary** — a second pass on a later day recomputes `sensorIrrigationAdvice` from persisted soil water, so the loop repeats. The probe's 1,460-day lifetime never expires inside the 365-day horizon, so the year boundary does not change its band; expired probes (later years) drop out of `sensorLive` while remaining on record, and drop to zero NAV. There is no sensor resale or reassignment seam (noted in `lat.md/scheduler.md#Capital automation`).
- **Economic summary (source-derived)** — 24,000¢ purchase + 1.5 owner-hours for a 0.62 multiplier on a ±12 mm error band. With exact `soilWaterMm` published in the default observation (SENS-01), the expected saving is zero; the only priced upkeep is the 3,500¢ recalibration which, after the first visit, is a permanent one-off (SENS-02). The probe therefore cannot pay for itself in the declared fixed-seed setup.

## Verdict for this stage

Settlement is once-only and durable, and the loop repeats. The economic gate fails: the sensor's advertised production benefit does not reach a priced outcome in the default observation mode, and its service curve is a one-time-payment exploit rather than a recurring cost.
