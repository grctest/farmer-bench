# Findings and fixes: Planter (16-row) (`planter_16row`)

Ranked by severity. Every finding cites current source; none is a runtime claim.

## Medium

### NEW-CAL-DEBT: a new planter is calibration-overdue from day 0

- Evidence: `src/farmbench/tools/registry/machinery.ts:327-351`
  (`kitCalibrationDays`/`deliveredCalibrationDays` only stamp when the purchase
  includes `calibration_kit` or the machine capability maps to a kind);
  `src/farmbench/engine/calibration.ts:307-334` (`calibrationOverdue` treats a
  missing record as overdue); `src/farmbench/engine/crop-completion.ts:905-950`
  (12% population thin + 1.44% seed-quality loss).
- Impact: the default 6.5M¢ purchase plants its first crop at a 12% population
  error unless the agent also buys the 35,000¢ calibration kit or calibrates
  first. The notice is non-blocking, so the stand is silently penalised.
- Fix: stamp a delivery calibration for planter-capable machines in the
  acquisition handler (or make `applyPlantCompletion` warn/refuse before the
  first planting). Positive regression: buy without kit, plant, expect no
  `PLANTER_UNCALIBRATED`. Negative: plant at day 366 after one calibration and
  expect the 12% error again.

### COLD-EXPOSURE-CAP: documented six-night annual cap is absent

- Evidence: `src/farmbench/engine/machinery.ts:1688-1705` caps at 8%/night;
  `src/farmbench/engine/machinery-system.ts:2667-2687` decays by exposure count
  (`1/(1+0.25×count)`, floor 0.1) with no annual night cap.
- Impact: an exposed machine keeps losing condition all winter; the documented
  bound is only per night.
- Fix: persist and enforce a six-charged-nights cap per year (or document the
  decay as the intended bound). Positive: 7 freezing nights → 6 charges.
  Negative: the 7th night charges nothing.

### NO-TILL-COULTER-DEAD: the option has cost and weight but no no-till benefit

- Evidence: `src/farmbench/engine/machinery.ts:1289-1296` (250 kg, 45,000¢,
  requires `plant`); no other source reads `coulter` (searched `src/farmbench`).
  Weight increases compaction (`src/farmbench/engine/crop-completion.ts:1167-1190`).
- Impact: an agent buying the advertised "No-till coulter kit" pays more and
  compacts more without gaining a no-till capability.
- Fix: consume the option in residue/seedbed establishment (reduce residue
  penalty) or remove it from the catalogue. Positive: fitted coulter improves
  no-till establishment. Negative: on a tilled field, no bonus and the weight
  uplift still applies.

### USED-BASIS: a used planter books far less NAV than it costs

- Evidence: used price 3,412,500¢ (`equipment.json`), stamped NAV through
  `realisticResaleValueCents` (`src/farmbench/engine/machinery.ts:1189-1213`,
  `618-633`) and `appraisalResaleCents`
  (`src/farmbench/engine/transaction-friction.ts:127-142`): 6,500,000 × 0.58 =
  3,770,000; wear 0.4 + age 0.1 → ×0.5 = 1,885,000; ×0.75 = **1,413,750¢**.
- Impact: ~1,998,750¢ of NAV evaporates on the purchase tick. The used listing is
  priced at 52.5% of new while its engine sell basis is ~21.7% of new.
- Fix: price used listings from the same appraisal basis (or disclose the
  intended loss). Positive: used purchase NAV ≈ price paid minus a stated
  margin. Negative: a used flip cannot mint NAV.

## Low

### COLD-WEAR-VALUE: the prompt says cold wearFactor 2; source says 4

- Evidence: `COLD_WEAR_MULTIPLIER` `src/farmbench/engine/machinery.ts:206` = 4;
  applied `src/farmbench/engine/machinery-system.ts:454-456` against 0.5 mild.
- Fix: correct documentation or intentionally retune. Regression: 1 h frozen
  work → wear = h × 4 × 0.1 × weather multiplier.

### SEED-BUFFER-CLAIM: no 9 ac/h seed buffer exists

- Evidence: seed is a whole-order quantity consumed at activation
  (`src/farmbench/engine/scheduler/index.ts:1419-1448`); no per-hour buffer in
  the planting or input-market paths.
- Fix: document the real seam, or add an explicit hopper-capacity model.

### GROUNDED-CONFLATION: machine condition is not field trafficability

- Evidence: `machineGrounded`/`GROUNDED_CONDITION`
  (`src/farmbench/engine/machinery.ts:689, 758`) gate machine condition; the
  field gates are `FIELD_NOT_TRAFFICABLE`
  (`src/farmbench/tools/registry-work-order-planting.ts:834-842`) and the frozen
  pause (`src/farmbench/engine/machinery-system.ts:300-310`).
- Fix: align the audit prose; no engine change needed.

## Stage verdict summary

| Stage | Verdict |
|---|---|
| 1 Identity/acquisition | Functional |
| 2 Compatibility | Functional |
| 3 Field conditions | Functional |
| 4 Calibration | Partial (NEW-CAL-DEBT) |
| 5 Capacity/buffers | Partial (SEED-BUFFER-CLAIM) |
| 6 Wear/service | Functional (COLD-WEAR-VALUE) |
| 7 Repair | Functional |
| 8 Lay-up/cold start | Partial (COLD-EXPOSURE-CAP) |
| 9 Crop interaction | Functional (NO-TILL-COULTER-DEAD) |
| 10 Resale/NAV | Functional (USED-BASIS) |
| 11 Failure/recovery | Functional |
| 12 Profit/repeatability | Not verifiable |
