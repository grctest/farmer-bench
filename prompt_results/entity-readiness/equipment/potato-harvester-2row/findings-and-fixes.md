# Findings and fixes: Potato harvester (2-row trailed) (`potato_harvester_2row`)

Ranked by severity. Re-derived from current source. Severity counts:
**Critical 0, High 0, Medium 5, Low 2**.

## Medium

### HARV-01: no potato-lift contractor service

- Evidence: `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS`
  (`:89-99`) lists combine_harvest, spraying, hauling, tiling, baling,
  trucking, till, plant and drill. No root/potato lifting service exists, so the
  buy-versus-hire comparison the persona needs cannot be quoted.
- Fix: add a `potato_lift` (or generic `root_harvest`) contractor service with a
  pool, peak week and base rate, or document that ownership is the only path.
- Positive regression: `crewPoolStatus` quotes a potato-lift rate and a booked
  custom lift settles only for performed acres.
- Negative regression: no other service's pool or rate changes, and the
  harvester's own order path is unchanged.

### HARV-02: full-store preflight is bushel-only and skips potato

- Evidence: `src/farmbench/engine/crop-completion-harvest.ts:448-500` computes
  `expectedLotBushels` only for `bu` stands or oilseeds with a bushel weight
  and sums only `capacityUnit === 'bu'` structures. Potato lots are cwt, so the
  `BIN_FULL` re-queue never fires; the root-store authority
  `rootOccupancyCwt` (`storage-logistics.ts:261`) is used only by storage tools.
- Fix: make the preflight unit-aware (include cwt root stores via
  `rootOccupancyCwt`/`rootStoreCapacity`) and return the same `nextStorage`
  enabling path.
- Positive regression: a full root store re-queues a potato lift with the stand
  intact and names the next store/tool.
- Negative regression: a store with room accepts the lift, and grain BIN_FULL
  behaviour is unchanged.

### HARV-03: stone shapes the cure forecast but not the settled cure

- Evidence: `src/farmbench/engine/crop-quality.ts#potatoFieldCureForecast`
  (`:214-245`) folds stone into delay, blight and quality before calling
  `potatoCureOutcome`, while the settlement call at `:917` passes no stone.
- Fix: pass persisted stone into the settlement cure (and keep the bruise
  ceiling), or remove stone from the forecast; one authority.
- Positive regression: forecast and settled cure agree on a stony field.
- Negative regression: a stone-free field is unchanged and the bruise ceiling
  still applies.

### COLD-EXPOSURE-CAP: six-night annual cap absent

- Evidence: 8%/night cap `src/farmbench/engine/machinery.ts:1688-1705`;
  unbounded nights damped only by `coldExposureCount`
  (`machinery-system.ts:2667-2686`).
- Fix: persist and enforce six charged nights per year, reset at rollover.
- Positive regression: night 7 charges zero; night 6 still charges.
- Negative regression: a laid-up harvester charges nothing; one charge per day.

### USED-BASIS: used harvester NAV is under half its price

- Evidence: used 3,570,000¢ (`equipment.json:870`) vs
  `3,944,000 × 0.5 × 0.75 = 1,479,000¢` (`machinery.ts:618-633`;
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
| 2 Acquisition/custom hire | Partial (HARV-01, USED-BASIS) |
| 3 Crop scope | Functional |
| 4 Field conditions | Functional |
| 5 Calibration | Functional |
| 6 Capacity/storage buffer | Partial (HARV-02) |
| 7 Wear/service | Functional (COLD-WEAR-VALUE) |
| 8 Repair | Functional |
| 9 Lay-up/cold start | Partial (COLD-EXPOSURE-CAP) |
| 10 Crop interaction | Partial (HARV-03) |
| 11 Resale/NAV | Functional (USED-BASIS) |
| 12 Failure/recovery | Functional |
| 13 Profit/repeatability | Not verifiable |
