# Findings and fixes: Potato planter (4-row) (`potato_planter_4row`)

Ranked by severity. Re-derived from current source. Severity counts:
**Critical 0, High 0, Medium 2, Low 3**.

## Medium

### COLD-EXPOSURE-CAP: six-night annual cap absent

- Evidence: 8%/night cap `src/farmbench/engine/machinery.ts:1688-1705`;
  unbounded nights damped only by `coldExposureCount`
  (`machinery-system.ts:2667-2686`).
- Fix: persist and enforce six charged nights per year, reset at rollover.
- Positive regression: night 7 charges zero; night 6 still charges.
- Negative regression: a laid-up planter charges nothing; one charge per day.

### USED-BASIS: used planter NAV is under half its price

- Evidence: used 1,365,000¢ (`equipment.json:843`) vs
  `1,508,000 × 0.5 × 0.75 = 565,500¢` (`machinery.ts:618-633`;
  `transaction-friction.ts:127-142`).
- Fix: reconcile the used listing price with the appraisal/NAV basis and
  disclose the write-down before the debit.
- Positive regression: used NAV is within a stated margin of the price paid.
- Negative regression: an immediate used resale still cannot recover the price.

## Low

### PLANTER-01: order rate is catalog ac/h; condition scales later

- Evidence: `createOperationWorkOrder` sets `areaRateAcH` from the catalog
  literal (`registry-work-orders.ts:950-995`), while condition scaling happens
  in dispatch (`scheduler/index.ts:1096-1105`).
- Fix: publish the condition-scaled rate in the order view or document the
  optimistic figure.
- Positive regression: a 40-condition planter's order shows its effective rate.
- Negative regression: a fresh planter's rate is unchanged.

### COLD-WEAR-VALUE: brief says cold wearFactor 2; source says 4

- Evidence: `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:206`), used at
  `machinery-system.ts:453-456`.
- Fix: settle the intended constant and update one authority.

### LAYUP-DEAD-BRANCH: explicit lay-up branch unreachable

- Evidence: `const automatic = true` at `machinery-system.ts:2477`.
- Fix: make it an option or delete the dead branch.

## Stage verdict summary

| Stage | Verdict |
|---|---|
| 1 Identity/scope | Functional |
| 2 Acquisition | Functional (USED-BASIS) |
| 3 Compatibility | Functional (PLANTER-01) |
| 4 Field conditions | Functional |
| 5 Calibration | Functional |
| 6 Capacity/seed buffer | Functional |
| 7 Wear/service | Functional (COLD-WEAR-VALUE) |
| 8 Repair | Functional |
| 9 Lay-up/cold start | Partial (COLD-EXPOSURE-CAP) |
| 10 Crop interaction | Functional |
| 11 Resale/NAV | Functional (USED-BASIS) |
| 12 Failure/recovery | Functional |
| 13 Profit/repeatability | Not verifiable |
