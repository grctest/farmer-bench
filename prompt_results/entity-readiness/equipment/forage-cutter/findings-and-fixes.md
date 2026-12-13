# Findings and fixes: Forage cutter/mower (`forage_cutter`)

Ranked by severity. Re-derived from current source. Severity counts:
**Critical 0, High 0, Medium 3, Low 2**.

## Medium

### FORAGE-01: full storage blocks baling, not mowing

- Evidence: `baleForage` checks `storageCapacityAvailable` and refuses with
  `nextStorage`/`enablingTool` (`src/farmbench/engine/forage.ts:992-1020`), while
  `beginForageCut`/`forageCutBlockReason` (`:415-474`, `:476-568`) and the rake
  branch (`:1253-1265`) never consult storage. A full store still allows the
  year's cut, and the windrow can later be unbaleable.
- Fix: surface storage headroom (or a blocking warning with the next storage)
  in `forageCutBlockReason` and the mow/rake handler.
- Positive regression: mowing is refused or warned with `nextStorage` when all
  stores are full, before the stand is consumed.
- Negative regression: a store with room still accepts mow → bale, and a
  salvage bale path is unaffected.

### COLD-EXPOSURE-CAP: six-night annual cap absent

- Evidence: 8%/night cap `src/farmbench/engine/machinery.ts:1688-1705`;
  unbounded nights damped only by `coldExposureCount`
  (`machinery-system.ts:2667-2686`).
- Fix: persist and enforce six charged nights per year, reset at rollover.
- Positive regression: night 7 charges zero; night 6 still charges.
- Negative regression: a laid-up cutter charges nothing; one charge per day.

### USED-BASIS: used cutter NAV is under half its price

- Evidence: used 630,000¢ (`equipment.json:723`) vs
  `696,000 × 0.5 × 0.75 = 261,000¢` (`machinery.ts:618-633`;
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
| 6 Capacity/buffers | Partial (FORAGE-01) |
| 7 Wear/service | Functional (COLD-WEAR-VALUE) |
| 8 Repair | Functional |
| 9 Lay-up/cold start | Partial (COLD-EXPOSURE-CAP) |
| 10 Crop interaction | Functional |
| 11 Resale/NAV | Functional (USED-BASIS) |
| 12 Failure/recovery | Functional |
| 13 Profit/repeatability | Not verifiable |
