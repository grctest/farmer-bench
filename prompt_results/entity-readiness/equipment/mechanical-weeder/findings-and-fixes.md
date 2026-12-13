# Findings and fixes: Mechanical weeder (`mechanical_weeder`)

Ranked by severity. Re-derived from current source for this audit. Severity
counts: **Critical 0, High 0, Medium 3, Low 2**.

## Medium

### WEED-01: cultivation does not move herbicide-resistance state

- Evidence: the mechanical pass persists `field.weedResistance`
  (`src/farmbench/engine/crop-operations.ts:179-250`, `:1693`) and applies it to
  its own efficacy, while herbicide resistance is derived only from spray
  orders by `src/farmbench/engine/agronomy.ts#fieldMoaResistance` (`:620`).
  Skipping a spray avoids new accrual but never relieves the existing record.
- Fix: in the agronomy resistance read (or the weed completion), apply a bounded
  rotation credit for mechanical passes on the same field, or publish the two
  records together and document that mechanical control is resistance-neutral.
- Positive regression: a field with a high herbicide-resistance record that
  receives two mechanical passes shows a lower effective resistance (or a
  disclosed neutral verdict) and the next spray's efficacy reflects it.
- Negative regression: a spray-only sequence still accrues resistance, and a
  mechanical pass alone never upgrades a herbicide label.

### COLD-EXPOSURE-CAP: six-night annual cap absent

- Evidence: per-night 8% cap `src/farmbench/engine/machinery.ts:1688-1705`;
  unbounded nights with only `coldExposureCount` damping
  (`machinery-system.ts:2667-2686`).
- Fix: persist and enforce six charged nights per `yearIndex`, reset at the year
  boundary.
- Positive regression: night 7 charges zero; night 6 still charges.
- Negative regression: a laid-up machine charges nothing; one charge per day.

### USED-BASIS: used weeder NAV is under half its price

- Evidence: used price 472,500¢ (`equipment.json:671`) vs appraisal basis
  `522,000 × 0.5 × 0.75 = 195,750¢` (`machinery.ts:618-633`;
  `transaction-friction.ts:127-142`).
- Fix: reconcile the used listing price with the appraisal/NAV basis and
  disclose the write-down before the debit.
- Positive regression: used NAV is within a stated margin of the price paid.
- Negative regression: immediate used resale still cannot recover the price.

## Low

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
| 1 Identity | Functional |
| 2 Acquisition | Functional (USED-BASIS) |
| 3 Compatibility | Functional |
| 4 Field conditions | Functional |
| 5 Calibration | Functional |
| 6 Capacity/fuel | Functional |
| 7 Wear/service | Functional (COLD-WEAR-VALUE) |
| 8 Repair | Functional |
| 9 Lay-up/cold start | Partial (COLD-EXPOSURE-CAP) |
| 10 Crop interaction | Partial (WEED-01) |
| 11 Resale/NAV | Functional (USED-BASIS) |
| 12 Failure/recovery | Functional |
| 13 Profit/repeatability | Not verifiable |
