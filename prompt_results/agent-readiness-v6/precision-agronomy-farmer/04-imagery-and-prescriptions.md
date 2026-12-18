# Stage 4 — Imagery and prescriptions

**Verdict: Partially functional.**

Imagery is a real purchased, noisy, dated reading; a fresh reading can drive per-zone variable-irrigation multipliers; a field with no zones is refused with `NO_MANAGEMENT_ZONES` naming `soil_test` and `samplingMode: precision_grid`; irrigation and fertigation book real work orders. The stage fails on effectiveness: the VRI multipliers are caller-authoritative and can inflate delivered water without a matching pumped-volume charge (PAF-01), and one field-level imagery reading produces a single uniform factor for every zone rather than zone-specific rates.

## Evidence matrix

| Claim | Public tool / action | Handler / engine symbol | Evidence class | Result |
| --- | --- | --- | --- | --- |
| Imagery order is priced and dated | `order_imagery` | `imagery.ts#orderImagery`: 90,000/180,000/120,000¢, expiry `revisitDays`, max 12 orders | source-verified | Pass |
| Imagery is noisy, hidden truth not published | `order_imagery` | `normal(...)` on the `imagery` stream, values clamped 0..1, confidence `1 - noiseScale*2` | source-verified | Pass |
| Sensors tighten imagery noise | `order_imagery` | `weatherSensorMultiplier(...) * (1 + cloudRisk)` | source-verified | Pass (prior imagery/sensor drift resolved) |
| Stale reading cannot be prescribed | `apply_imagery_prescription` | `imageryFresh` → `PRECONDITION_FAILED` with `enablingTool: order_imagery` | source-verified | Pass |
| No zones names the enabling soil test | `apply_imagery_prescription` | `NO_MANAGEMENT_ZONES` with `enablingTool: 'soil_test'`, `args: { samplingMode: 'precision_grid' }` | source-verified | Pass |
| Prescription is charged | `apply_imagery_prescription` | `PRESCRIPTION_COST_CENTS = 45_000` posted to `labor`/`cash` | source-verified | Pass |
| Prescription writes per-zone VRI multipliers | `apply_imagery_prescription` | `setVariableIrrigation(field, zones.map(zone => ({ zoneId, factor: advice.irrigationFactor })))` | source-verified | Pass, but same factor on every zone |
| VRI factors are bounded and zone-checked | `set_variable_irrigation` | `setVariableIrrigation`: 1..6 entries, unique zones, 0.5..1.5, known zone | source-verified | Pass |
| VRI factors are state-derived | `set_variable_irrigation` | **No**: any caller value 0.5..1.5 is accepted with no prescription/evidence link | source-verified | **Fail** (PAF-01) |
| VRI settlement is per zone | irrigation completion | `water-rights.ts` line ~1890 `settleVariableIrrigation(field, appliedMm)`; per-zone `effectiveMm = appliedMm × factor` | source-verified | Pass mechanically |
| Pumped volume priced on applied mm | irrigation completion | `volumeMl`, `energyKwh`, `costCents` from `appliedMm`, **not** from weighted effective mm | source-verified | **Fail** (PAF-01: 1.5× water at 1× cost) |
| Irrigation order is runnable at booking | `schedule_irrigation` / `irrigate_field` | `createIrrigateWorkOrder` → `maybeActivateCropWorkOrder(..., requireRunnable: true)` | source-verified | Pass |
| Sensor advice is noisy and sensor-aware | `schedule_irrigation` | `sensor-irrigation.ts#sensorIrrigationAdvice` uses `moistureNoiseMultiplier`; drift accrual and paid recalibration | source-verified | Pass |
| Fertigation is atomic | `schedule_fertigation` | irrigation booked first; on fertilizer failure the handler returns the original `state` (`irrigationOrderRolledBack: true`) | source-verified | Pass |
| Fertigation zone rates validated | `schedule_fertigation` | `planFertigationZoneRates` (≤6, known zone, positive rate) | source-verified | Pass |
| Imagery alerts are actionable | `get_imagery_status` | `imageryAlerts` fires at `IMAGERY_EXPIRY_WARNING_DAYS = 2` and after expiry, naming `order_imagery` | source-verified | Pass |
| Real production callers exist | tick | `settleVariableIrrigation` called by irrigation completion; `setVariableIrrigation` called by the tools and by `applyImageryPrescription` | source-verified | Pass |

## Full trace

### 1. Discovery

`order_imagery` (field_work order 155, `M/A/E`), `apply_imagery_prescription` (156, `M/A/E`), `get_imagery_status` (157, `*`, read-only), `set_variable_irrigation` (crop-animal-expansion order 146, `M/A/E`), `schedule_irrigation` (146.5) and `schedule_fertigation` (147) are registered once each. `set_variable_irrigation` is not dry-run wrapped (field_work is a dry-run domain only when the dispatcher passes the flag; `DRY_RUN_DOMAINS` includes `field_work`, so it accepts `dry_run`).

### 2. Enabling and reachability

- Imagery needs a field and cash; applying needs a fresh order and at least one zone.
- At opening the field has realism zones `Z-01`/`Z-02`, so `NO_MANAGEMENT_ZONES` is not hit by default; it is hit on a field whose zones were removed, and the message correctly points to a precision-grid soil test.
- Irrigation needs a water right/well; the home-yard parcel feature makes `ensureFieldWater` create a well/right lazily.

### 3. Execution

- `orderImagery` draws vigour/moisture/nitrogen from hidden field truth plus normal noise keyed by `(seed, 'imagery', day, phase, index)`, scales noise by the weather-sensor multiplier, stores a bounded order with a dated expiry and posts the fee.
- `applyImageryPrescription` validates freshness/id/cash, turns the reading into `nitrogenFactor = 1.1 − N×0.4` and `irrigationFactor = 1.2 − moisture×0.5`, then writes the *same* irrigation factor to every listed zone.
- `schedule_irrigation` reads a noisy soil-moisture estimate, picks `advisedMm = min(50, 0.75×FC − observed)`, creates an irrigation order and binds it (requireRunnable).
- `schedule_fertigation` creates irrigation then fertilizer; either both persist or the original state is returned.

### 4. Settlement

At irrigation completion, `settleVariableIrrigation` returns per-zone settlements. The field-level effective depth is the acreage-weighted mean of `appliedMm × factor × deliveryFactor`. The pumped volume, energy and cost use `appliedMm` only. Consequently a caller who sets every zone to 1.5 receives 1.5× the soil water for the same metered pass; a caller who sets 0.5 pays the same for half the water. This is PAF-01 (matches the prior PA-03 lead).

### 5. Observation

`get_imagery_status` publishes each order's expiry, days-to-expiry, freshness, advice and alerts. `get_field_status` publishes water budget and irrigation window. `vriSettlement` is written onto the field but is not surfaced by any orientation tool (it is internal state).

### 6. Ledger and NAV

Imagery and prescription fees post to `professional_fees`/`labor` with cash credits. VRI itself posts nothing; it changes soil water (a yield and NAV input) at the next irrigation. The water right records `usedMl` from pumped mm.

### 7. Invariants

`assertFieldChemicalState` bounds field chemistry; zone water is bounded by the field-capacity clamp at settlement. The VRI record is bounded to 6 zones and 0.5..1.5 by `setVariableIrrigation`; no invariant checks that the weighted mean is ≤ 1.

### 8. Repeatability

Imagery orders are capped at 12 and expire by revisit days; applying a prescription twice is allowed (it overwrites the same VRI record and charges twice). A second irrigation pass repeats settlement. Nothing here is non-deterministic.

## Issues

- **PAF-01** (High): caller VRI multipliers over-apply water without metered cost.
