# Findings and fixes: Pull-type sprayer (60 ft) (`sprayer_pull_60ft`)

Ranked by severity. Every finding cites current source; none is a runtime claim.

## Medium

### WATER-BUFFER-MISSING: no chemical/water tank buffer or refill step

- Evidence: `waterVolumeLPerAc` is only validated and carried
  (`src/farmbench/engine/application-constraints.ts:1252-1292`,
  `src/farmbench/engine/crop-operations.ts:1009`); `manage_sprayer` has no refill
  action (`src/farmbench/tools/registry/sprayer-hygiene.ts:69-277`).
- Impact: the advertised "short tank queues with a refill step" loop cannot
  happen. Chemical *inventory* shortage does queue with `order_input`
  (`src/farmbench/tools/registry-work-orders.ts:1985-2005`).
- Fix: add a tank capacity to the sprayer state, debit carrier water, and queue
  with a named `refill` action. Positive: rate × acres over tank → queued with
  refill. Negative: a refill cannot exceed capacity.

### NEW-CAL-DEBT: new and starting-fleet sprayers are overdue from day 0

- Evidence: no scenario/delivery calibration stamp
  (`src/farmbench/tools/registry/machinery.ts:327-351`); missing record counts as
  overdue (`src/farmbench/engine/calibration.ts:307-334`); 15% over-rate applied
  (`src/farmbench/engine/crop-operations.ts:884-898`).
- Impact: the first spray consumes extra chemical and can burn the crop.
- Fix: stamp delivery calibration for sprayer-capable machines or warn before the
  first pass. Positive: first spray uses the labelled rate. Negative: at day 181
  without recalibration the over-rate returns.

### COLD-EXPOSURE-CAP: six-night annual cap not implemented

- Evidence: 8%/night cap `src/farmbench/engine/machinery.ts:1700-1704`; decay
  with no annual cap `src/farmbench/engine/machinery-system.ts:2667-2687`.
- Fix: persist and enforce six charged nights per year. Positive: 7 nights → 6
  charges. Negative: the 7th charges nothing.

### USED-BASIS: used sprayer NAV is about half its price

- Evidence: used price 1,155,000¢ (`equipment.json`); stamped through
  `realisticResaleValueCents` (`src/farmbench/engine/machinery.ts:1189-1213`) and
  `appraisalResaleCents` (`src/farmbench/engine/transaction-friction.ts:127-142`):
  2,200,000 × 0.58 = 1,276,000; wear 0.4 + age 0.1 → ×0.5 = 638,000; ×0.75 =
  **478,500¢**.
- Fix: price used listings from the appraisal basis. Positive: used NAV ≈ paid
  price minus a stated margin. Negative: a used flip cannot mint NAV.

## Low

### COLD-WEAR-VALUE: prompt says cold wearFactor 2; source says 4

- Evidence: `COLD_WEAR_MULTIPLIER` `src/farmbench/engine/machinery.ts:206`;
  applied `src/farmbench/engine/machinery-system.ts:454-456`.
- Fix: align documentation or retune. Regression: 1 h frozen spray → h × 4 × 0.1
  × weather.

### DRAIN-ID: sprayer lay-up keys on an id substring

- Evidence: `machine.equipmentId?.includes('sprayer')`
  `src/farmbench/engine/machinery-system.ts:2523, 2559`.
- Fix: resolve `catalog.kind === 'sprayer'`. Positive: renamed sprayer still
  drains. Negative: a non-sprayer with "sprayer" in its id is not treated as one.

### RTK-OVERLAP: overlap waste depends on RTK, not only calibration

- Evidence: `overlap = overlapWastePct(!rtkInstalled)`
  `src/farmbench/engine/machinery-system.ts:1286-1293`. With `guidance_rtk_kit`
  the overlap share is zero even when the sprayer is overdue. Documented as a
  remaining caveat; not a defect by itself, but the brief implies unconditional
  overlap waste.

## Stage verdict summary

| Stage | Verdict |
|---|---|
| 1 Identity/acquisition | Functional |
| 2 Compatibility | Functional |
| 3 Field/weather | Functional |
| 4 Calibration | Partial (NEW-CAL-DEBT) |
| 5 Capacity/buffers | Partial (WATER-BUFFER-MISSING) |
| 6 Wear/service | Functional (COLD-WEAR-VALUE) |
| 7 Repair | Functional |
| 8 Lay-up/cold start | Partial (COLD-EXPOSURE-CAP, DRAIN-ID) |
| 9 Crop interaction | Functional |
| 10 Resale/NAV | Functional (USED-BASIS) |
| 11 Failure/recovery | Functional |
| 12 Profit/repeatability | Not verifiable |
