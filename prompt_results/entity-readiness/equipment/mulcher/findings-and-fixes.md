# Findings and fixes: Mulcher (`mulcher`)

Ranked by severity. Every finding cites current source.

## Medium

### MULCHER-M-01: residue-incorporation calibration debit has no settlement consumer

- Evidence: `mulcherCalibrationLossPct` (`src/farmbench/engine/calibration.ts:163-166`)
  and `MULCHER_MAX_RESIDUE_LOSS_PCT` (`calibration.ts:160`) are defined, but a
  search of `src/farmbench` finds no caller outside their own definition. The
  calibration kind is registered for the mulcher
  (`src/farmbench/tools/registry/machinery-logistics.ts:105`), so the agent pays
  1 h of calibration labour with no mulch benefit.
- Fix: consume the loss in the mulch branch of
  `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:2100-2160`)
  or remove the kind. Positive: an overdue mulcher incorporates 5% less residue.
  Negative: a calibrated mulcher takes no debit.

### COLD-EXPOSURE-CAP: six-night annual cap absent

- Evidence: `src/farmbench/engine/machinery.ts:1700-1704`;
  `src/farmbench/engine/machinery-system.ts:2667-2687`.
- Fix: persist and enforce six charged nights per year.

### USED-BASIS: used mulcher NAV is under half its price

- Evidence: used 630,000¢; `realisticResaleValueCents`
  (`src/farmbench/engine/machinery.ts:1189-1213`) and `appraisalResaleCents`
  (`src/farmbench/engine/transaction-friction.ts:127-142`): 1,200,000 × 0.58 =
  696,000; ×0.5; ×0.75 = **261,000¢**.
- Fix: price used listings from the appraisal basis.

## Low

### COLD-WEAR-VALUE: brief says cold wearFactor 2; source says 4

- Evidence: `COLD_WEAR_MULTIPLIER` `src/farmbench/engine/machinery.ts:206`;
  `src/farmbench/engine/machinery-system.ts:454-456`.

## Stage verdict summary

| Stage | Verdict |
|---|---|
| 1 Identity/discovery | Functional |
| 2 Acquisition/used | Functional |
| 3 Compatibility | Functional |
| 4 Field conditions | Functional |
| 5 Calibration | Partial (MULCHER-M-01) |
| 6 Capacity/fuel | Functional |
| 7 Wear/service | Functional (COLD-WEAR-VALUE) |
| 8 Repair | Functional |
| 9 Lay-up/cold start | Partial (COLD-EXPOSURE-CAP) |
| 10 Crop interaction | Functional |
| 11 Resale/NAV | Functional (USED-BASIS) |
| 12 Failure/recovery | Functional |
| 13 Profit/repeatability | Not verifiable |
