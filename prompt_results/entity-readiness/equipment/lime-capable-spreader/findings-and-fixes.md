# Findings and fixes: Lime-capable spreader (`lime_capable_spreader`)

Ranked by severity. Every finding cites current source and was re-derived for
this audit. Severity counts: **Critical 0, High 1, Medium 4, Low 2**.

## High

### LIME-WIDTH-CAPACITY: lime order is planned at 6 m, not the 12.2 m spreader

- Evidence: `createLimeWorkOrder` calls `createOperationWorkOrder` without an
  equipment catalog and never passes the spreader as the capacity implement
  (`src/farmbench/tools/registry-work-order-lime.ts:180-189`), so
  `implementRow` is undefined and the legacy 6 m / 6 kph / 0.8 defaults apply
  (`src/farmbench/tools/registry-work-orders.ts:869-995`). The same handler
  returns `workingWidthM: 12.2` (`registry-work-order-lime.ts:251`), and
  activation prices session hours from the stale `order.areaRateAcH`
  (`registry-work-order-activation.ts:984`).
- Fix: pass `context?.catalog?.equipment` to `createOperationWorkOrder` and
  resolve the bound `spreaderId` as the capacity implement (extend
  `implementIds` for `lime_soil`, or supply `attachmentId`).
- Positive regression: a 40-acre lime order on a 12.2 m spreader plans the
  same passes/distance as `planOperation` at width 12.2 and reports that width;
  session hours and fuel match.
- Negative regression: a 75 hp tractor is still required, and a kit-less
  spreader is still refused.

## Medium

### LIME-HOPPER-CAP: 400 kg hopper is metadata, not a per-pass cap

- Evidence: `LIME_HOPPER_CAPACITY_KG` is used only for
  `hopperLoads = ceil(tons × 1000 / 400)` (`registry-work-order-lime.ts:22`,
  `:99-101`); `hopperLoads` is persisted and shape-checked
  (`state/invariants.ts:927-929`) but never bounds a pass or forces a refill.
- Fix: either cap `tonsPerAcre × acres` per pass at the hopper capacity and
  split/queue refills, or remove the buffer claim and the load count.
- Positive regression: an order above 400 kg is split into priced refill passes,
  and an empty hopper pauses with a refill code.
- Negative regression: an order within one hopper still completes in one pass
  and consumes exactly its tonnes.

### LIME-INVENTORY-OVERSOLD: lime is not reserved between orders

- Evidence: booking checks on-hand tonnes (`registry-work-order-lime.ts:106-116`)
  but nothing reserves them; completion consumes lots and throws when short
  (`src/farmbench/engine/crop-operations.ts:741-745`), which the dispatcher
  classifies as a harness error.
- Fix: reserve tonnes on the order/lot at booking (or re-check at dispatch) and
  pause with `INSUFFICIENT_INVENTORY` + `order_input` instead of throwing.
- Positive regression: two orders for the same tonnes leave the second queued
  with an actionable refusal, and the first completes.
- Negative regression: cancelling the first releases the tonnes to the second.

### COLD-EXPOSURE-CAP: six-night annual cap absent

- Evidence: per-night cap `src/farmbench/engine/machinery.ts:1688-1705`; Night
  damping only by `coldExposureCount` (`machinery-system.ts:2667-2686`).
- Fix: persist and enforce six charged nights per `yearIndex`, reset at year
  rollover.
- Positive regression: night 7 charges zero; night 6 still charges.
- Negative regression: a laid-up machine charges nothing; one charge per day.

### USED-BASIS: used spreader NAV is under half its price

- Evidence: used 1,260,000¢ (`equipment.json:651`) vs
  `appraisalResaleCents` basis 1,392,000 × 0.5 × 0.75 = 522,000¢
  (`machinery.ts:618-633`; `transaction-friction.ts:127-142`).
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
| 1 Identity | Functional |
| 2 Acquisition | Functional (USED-BASIS) |
| 3 Factory option | Functional |
| 4 Field conditions | Functional |
| 5 Calibration | Functional |
| 6 Capacity/fuel | Partial (LIME-WIDTH-CAPACITY) |
| 7 Wear/service | Functional (COLD-WEAR-VALUE) |
| 8 Repair | Functional |
| 9 Lay-up/cold start | Partial (COLD-EXPOSURE-CAP) |
| 10 Crop interaction | Partial (LIME-HOPPER-CAP, LIME-INVENTORY-OVERSOLD) |
| 11 Resale/NAV | Functional (USED-BASIS) |
| 12 Failure/recovery | Functional (LIME-INVENTORY-OVERSOLD carried) |
| 13 Profit/repeatability | Not verifiable |
