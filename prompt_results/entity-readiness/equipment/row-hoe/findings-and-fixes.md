# Findings and fixes: Row hoe (`row_hoe`)

Ranked by severity. Re-derived from current source. Severity counts:
**Critical 0, High 0, Medium 3, Low 3**.

## Medium

### WEED-01: cultivation does not move herbicide-resistance state

- Evidence: mechanical passes persist `field.weedResistance`
  (`src/farmbench/engine/crop-operations.ts:179-250`, `:1693`), while herbicide
  resistance derives only from spray orders (`src/farmbench/engine/agronomy.ts#fieldMoaResistance`, `:620`).
- Fix: add a bounded rotation credit or a combined resistance readout in `fieldMoaResistance` / the weed completion.
- Positive regression: a resistant field that gets hoe passes shows relief (or a disclosed neutral verdict), and the next spray reflects it.
- Negative regression: a spray-only sequence still accrues, and a hoe pass never upgrades a herbicide label.

### COLD-EXPOSURE-CAP: six-night annual cap absent

- Evidence: 8%/night cap `machinery.ts:1688-1705`; unbounded nights damped only by `coldExposureCount` (`machinery-system.ts:2667-2686`).
- Fix: persist and enforce six charged nights per year, reset at rollover.
- Positive regression: night 7 charges zero; night 6 still charges.
- Negative regression: a laid-up hoe charges nothing; one charge per day.

### USED-BASIS: used row-hoe NAV is under half its price

- Evidence: used 210,000¢ (`equipment.json:705`) vs `232,000 × 0.5 × 0.75 = 87,000¢` (`machinery.ts:618-633`; `transaction-friction.ts:127-142`).
- Fix: reconcile the used listing price with the appraisal/NAV basis and disclose the write-down before the debit.
- Positive regression: used NAV is within a stated margin of the price paid.
- Negative regression: an immediate used resale still cannot recover the price.

## Low

### HOE-01-PARTIAL: row-spacing gate is a generic floor

- Evidence: activation refuses only when persisted `rowSpacingM < 0.3` (`registry-work-order-activation.ts:865-880`); the catalog publishes no hoe row spacing or track width to compare with the planted rows.
- Fix: publish a hoe row-spacing/track width in the catalog and compare against the field rows.
- Positive regression: a hoe whose spacing cannot fit the planted rows is refused with both numbers.
- Negative regression: a matched hoe proceeds, and a field with no row metadata still books the pass with a disclosed assumption.

### COLD-WEAR-VALUE: brief says cold wearFactor 2; source says 4

- Evidence: `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:206`), used at `machinery-system.ts:453-456`.
- Fix: settle the intended constant and update one authority.

### LAYUP-DEAD-BRANCH: explicit lay-up branch unreachable

- Evidence: `const automatic = true` at `machinery-system.ts:2477`.
- Fix: make it an option or delete the dead branch.

## Stage verdict summary

| Stage | Verdict |
|---|---|
| 1 Identity | Functional |
| 2 Acquisition | Functional (USED-BASIS) |
| 3 Compatibility | Functional (HOE-01 partial) |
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
