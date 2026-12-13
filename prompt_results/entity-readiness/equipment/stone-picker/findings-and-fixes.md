# Findings and fixes: Stone picker (`stone_picker`)

Ranked by severity. Every finding cites current source and was re-derived for
this audit. Severity counts: **Critical 0, High 0, Medium 3, Low 4**.

## Medium

### COLD-EXPOSURE-CAP: six-night annual cap absent

- Evidence: the per-night 8% cap is `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`
  (`machinery.ts:1688-1705`); the Night pass keeps charging past any sixth
  night, damping only by `max(0.1, 1/(1 + coldExposureCount × 0.25))`
  (`src/farmbench/engine/machinery-system.ts:2667-2686`). No annual counter or
  refusal exists.
- Fix: in `applyMachineColdExposure` (`machinery-system.ts:2606`), refuse a
  further charge once `coldExposureCount >= 6` for the current `yearIndex`
  (persist the count on the machine seam) and keep the reset at year rollover.
- Positive regression: an uncovered picker exposed on seven freezing nights
  loses condition on nights 1-6 and exactly zero on night 7; the count resets
  at the next year index.
- Negative regression: a laid-up picker still loses zero; a machine exposed
  twice on one day is charged once (the machine-day stamp still holds).

### USED-BASIS: used stone picker NAV is under half its price

- Evidence: a used picker costs 787,500¢ (`equipment.json:624`) but
  `realisticResaleValueCents` (`machinery.ts:618-633`) through
  `appraisalResaleCents` (`transaction-friction.ts:127-142`) books
  `870,000 × (1 − 0.4 − 0.1) × 0.75 = 326,250¢` at condition 58 / 2,000 h.
- Fix: reconcile the used listing price with the appraisal basis (either stamp
  `fullConditionValueCents` from the paid price and price the used machine at a
  stated margin, or publish the appraisal haircut on the listing so the buyer
  sees the NAV they will book).
- Positive regression: used purchase NAV is within a declared margin of the price
  paid and the buy tool reports the expected write-down before the debit.
- Negative regression: buying used and immediately selling still cannot
  recover the price (no flip mint), and a new unit keeps full value.

### STONE-01: stone load does not reach `potatoBlightQuality`

- Evidence: `src/farmbench/engine/crop-quality.ts#potatoBlightQuality`
  (`crop-quality.ts:106-109`) takes only `pressure`; stone is priced separately
  as dockage (`crop-completion-harvest.ts:690-710`) and in
  `harvestQualityOverlay` (`crop-quality.ts:840-854`).
- Fix: either feed persisted stone load into the potato quality input (an
  explicit, documented term in `potatoBlightQuality` or its caller) or correct
  the documented claim so "stone load lowers potato quality" stops at dockage.
- Positive regression: a potato lot lifted at stone load 3 with equal blight
  pressure grades no better than at load 0, and the readout names the stone term.
- Negative regression: a non-stone crop's blight quality is unchanged, and the
  existing dockage is not counted twice.

## Low

### COLD-WEAR-VALUE: brief says cold wearFactor 2; source says 4

- Evidence: `COLD_WEAR_MULTIPLIER` is 4 (`machinery.ts:206`) and is used as
  `freezing ? 4 : 0.5` (`machinery-system.ts:453-456`).
- Fix: decide the intended constant and update either the published brief or
  the source; do not keep two authorities.

### LAYUP-DEAD-BRANCH: explicit-request lay-up branch is unreachable

- Evidence: `const automatic = true` at `machinery-system.ts:2477` makes the
  `else if` request branch dead.
- Fix: make `automatic` a real option or delete the dead branch so the
  `lay_up_machine` request path is not implied twice.

### STONE-02-CAVEAT: "gate skipped when stoneLoad is undefined" is stale

- Evidence: `registry-work-orders.ts:519` normalises undefined to 0 and every
  published ceiling is ≥ 0, so the order is refused. The opening scenario
  always stamps a load (`scenario.ts:713-716`).
- Fix: update the caveat list; optionally return the raw `null` in the refusal
  data (it already does: `stoneLoad: field.stoneLoad ?? null`) and add a
  regression test for an undefined load.

### HARVEST-STONE-STATE-UNWIRED: `stoneStatePct` has no production caller

- Evidence: declared at `harvest.ts:120` and consumed at `harvest.ts:875`, but
  no caller passes it; the live bruise path is `harvestQualityOverlay`.
- Fix: remove the unused input or wire the persisted stone state through one
  authority.

## Stage verdict summary

| Stage | Verdict |
|---|---|
| 1 Identity/discovery | Functional |
| 2 Acquisition/used | Functional (USED-BASIS) |
| 3 Compatibility | Functional |
| 4 Field conditions | Functional |
| 5 Calibration | Functional |
| 6 Capacity/fuel | Functional |
| 7 Wear/service | Functional (COLD-WEAR-VALUE) |
| 8 Repair | Functional |
| 9 Lay-up/cold start | Partial (COLD-EXPOSURE-CAP) |
| 10 Crop interaction | Partial (STONE-01) |
| 11 Resale/NAV | Functional (USED-BASIS) |
| 12 Failure/recovery | Functional |
| 13 Profit/repeatability | Not verifiable |
