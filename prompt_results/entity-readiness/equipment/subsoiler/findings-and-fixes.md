# Findings and fixes: Subsoiler (`subsoiler`)

Ranked by severity. Every finding cites current source.

## Medium

### COLD-EXPOSURE-CAP: six-night annual cap absent

- Evidence: `src/farmbench/engine/machinery.ts:1700-1704`;
  `src/farmbench/engine/machinery-system.ts:2667-2687`.
- Fix: persist and enforce six charged nights per year. Positive: the 7th night
  charges nothing. Negative: the 6th still charges.

### USED-BASIS: used subsoiler NAV is under half its price

- Evidence: used 472,500¢; `realisticResaleValueCents`
  (`src/farmbench/engine/machinery.ts:1189-1213`) and `appraisalResaleCents`
  (`src/farmbench/engine/transaction-friction.ts:127-142`): 900,000 × 0.58 =
  522,000; wear 0.4 + age 0.1 → ×0.5 = 261,000; ×0.75 = **195,750¢**.
- Fix: price used listings from the appraisal basis. Positive: used NAV ≈ paid
  price minus a stated margin. Negative: no used flip mint.

## Low

### COLD-WEAR-VALUE: prompt says cold wearFactor 2; source says 4

- Evidence: `COLD_WEAR_MULTIPLIER` `src/farmbench/engine/machinery.ts:206`;
  `src/farmbench/engine/machinery-system.ts:454-456`.

### UPTAKE-CLAIM-NUANCE: the crop benefit is the soil-grading factor, not uptake

- Evidence: `src/farmbench/engine/soil-grading.ts:549-551` consumed at
  `src/farmbench/engine/crop-completion-harvest.ts:700`; no water/nutrient
  uptake reader of `rootingDepthCm`/`deepCompaction` exists.

### TRAFFIC-REFUSAL-VS-QUEUE: untrafficable field is refused, not queued

- Evidence: `src/farmbench/tools/registry/field-work.ts:195-205`.

## Stage verdict summary

| Stage | Verdict |
|---|---|
| 1 Identity/acquisition | Functional |
| 2 Compatibility | Functional |
| 3 Field conditions | Functional |
| 4 Settings/depth/calibration | Functional |
| 5 Capacity/fuel | Functional (TRAFFIC-REFUSAL-VS-QUEUE) |
| 6 Wear/service | Functional (COLD-WEAR-VALUE) |
| 7 Repair | Functional |
| 8 Lay-up/cold start | Partial (COLD-EXPOSURE-CAP) |
| 9 Crop interaction | Functional (UPTAKE-CLAIM-NUANCE) |
| 10 Resale/NAV | Functional (USED-BASIS) |
| 11 Failure/recovery | Functional |
| 12 Profit/repeatability | Not verifiable |
