# Findings and fixes: Beet defoliator + lifter set (`beet_defoliator_lifter`)

Ranked by severity. Re-derived from current source. Severity counts:
**Critical 0, High 0, Medium 4, Low 2**.

## Medium

### BEET-01: co-op contract is a price fallback, not a gate

- Evidence: `src/farmbench/engine/market-sale-paths.ts:655-658` prices unsigned
  sugar beet at the published 0.8× spot fallback; no no-contract refusal exists
  at lift or settlement.
- Fix: either enforce the contract at lift and sale (with `sign_contract` as the
  enabling tool) or document the 0.8× fallback as the intended marketing model
  in every readout.
- Positive regression: an unsigned beet sale is refused with an enabling
  contract tool, and a signed sale settles at the contracted factor.
- Negative regression: a signed contract is unaffected, and no other crop's
  sale path changes.

### BEET-02: full-clamp preflight covers bushel lots only

- Evidence: `src/farmbench/engine/crop-completion-harvest.ts:448-500` computes
  bushels only for `bu` stands/oilseeds and sums only `capacityUnit === 'bu'`
  structures; root stores are cwt (`rootOccupancyCwt`,
  `storage-logistics.ts:261`).
- Fix: make the preflight unit-aware and include root stores, returning the
  same `nextStorage`/enabling path.
- Positive regression: a full clamp re-queues a beet lift with the stand intact.
- Negative regression: a clamp with room accepts the lift, and grain BIN_FULL
  is unchanged.

### COLD-EXPOSURE-CAP: six-night annual cap absent

- Evidence: 8%/night cap `machinery.ts:1688-1705`; unbounded nights damped only
  by `coldExposureCount` (`machinery-system.ts:2667-2686`).
- Fix: persist and enforce six charged nights per year, reset at rollover.
- Positive regression: night 7 charges zero; night 6 still charges.
- Negative regression: a laid-up set charges nothing; one charge per day.

### USED-BASIS: used beet-set NAV is under half its price

- Evidence: used 4,462,500¢ (`equipment.json:897`) vs
  `4,930,000 × 0.5 × 0.75 = 1,848,750¢` (`machinery.ts:618-633`;
  `transaction-friction.ts:127-142`).
- Fix: reconcile the used listing price with the appraisal/NAV basis and
  disclose the write-down before the debit.
- Positive regression: used NAV is within a stated margin of the price paid.
- Negative regression: an immediate used resale still cannot recover the price.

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
| 1 Identity/scope | Functional |
| 2 Acquisition | Functional (USED-BASIS) |
| 3 Crop scope | Functional |
| 4 Field conditions | Functional |
| 5 Calibration | Functional |
| 6 Capacity/clamp buffer | Partial (BEET-02) |
| 7 Wear/service | Functional (COLD-WEAR-VALUE) |
| 8 Repair | Functional |
| 9 Lay-up/cold start | Partial (COLD-EXPOSURE-CAP) |
| 10 Crop/marketing interaction | Partial (BEET-01) |
| 11 Resale/NAV | Functional (USED-BASIS) |
| 12 Failure/recovery | Functional |
| 13 Profit/repeatability | Not verifiable |
