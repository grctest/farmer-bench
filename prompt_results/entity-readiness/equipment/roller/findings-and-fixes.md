# Findings and fixes: Roller (`roller`)

Ranked by severity. Every finding cites current source.

## Medium

### COLD-EXPOSURE-CAP: six-night annual cap absent

- Evidence: 8%/night cap `src/farmbench/engine/machinery.ts:1700-1704`; decay
  with no annual cap `src/farmbench/engine/machinery-system.ts:2667-2687`.
- Fix: persist and enforce six charged nights per year. Positive: the 7th night
  charges nothing. Negative: the 6th still charges.

### USED-BASIS: used roller NAV is under half its price

- Evidence: used 367,500¢; `realisticResaleValueCents`
  (`src/farmbench/engine/machinery.ts:1189-1213`) and `appraisalResaleCents`
  (`src/farmbench/engine/transaction-friction.ts:127-142`): 700,000 × 0.58 =
  406,000; wear 0.4 + age 0.1 → ×0.5 = 203,000; ×0.75 = **152,250¢**.
- Fix: price used listings from the appraisal basis. Positive: used NAV ≈ paid
  price minus a stated margin. Negative: no used flip mint.

## Low

### COLD-WEAR-VALUE: brief says cold wearFactor 2; source says 4

- Evidence: `COLD_WEAR_MULTIPLIER` `src/farmbench/engine/machinery.ts:206`;
  `src/farmbench/engine/machinery-system.ts:454-456`.

### ROLLER-R-02: `crustingStandFactor` is a deprecated alias

- Evidence: `src/farmbench/engine/timing-curves.ts:227-228`. The live roll path is
  the crust accumulator in `src/farmbench/engine/crop-operations.ts:2188-2264`.
  Fix: retire the alias or mark it observation-only everywhere.

## Resolved since the prompt's caveat list

- **ROLLER-R-01** (second roller purchase allowed): the roller is not in the
  starting fleet, so `duplicateEquipmentAcquisition`
  (`src/farmbench/tools/registry/machinery.ts:606-618`) refuses a second buy
  with `DUPLICATE_EQUIPMENT`.
- **ROLL-NO-CALIBRATION**: `calibrationKindsForMachine`
  (`src/farmbench/tools/registry/machinery-logistics.ts:69-110`) returns `[]`
  for a roller, so no fake overdue state is applied.

## Stage verdict summary

| Stage | Verdict |
|---|---|
| 1 Identity/discovery | Functional |
| 2 Acquisition/used | Functional |
| 3 Compatibility | Functional |
| 4 Field conditions | Functional |
| 5 Calibration | Functional |
| 6 Capacity/fuel | Functional |
| 7 Wear/service | Functional (COLD-WEAR-VALUE) |
| 8 Repair | Functional |
| 9 Lay-up/cold start | Partial (COLD-EXPOSURE-CAP) |
| 10 Crop interaction | Functional |
| 11 Resale/NAV | Functional (USED-BASIS) |
| 12 Failure/recovery | Functional |
| 13 Profit/repeatability | Not verifiable |
