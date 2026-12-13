# Findings and fixes: Baler + hay equipment (`baler_hay_equipment`)

Ranked by severity. Every finding cites current source.

## Medium

### BALER-CAL-DUPLICATE: two calibration consequences, one dead

- Evidence: live path `applyForageWorkOrderCompletion`
  (`src/farmbench/engine/forage.ts:1272-1281`) multiplies bale quality by the
  calibration loss; the older branch at
  `src/farmbench/engine/machinery-system.ts:1429-1471` looks up lot
  `L-${order.id}`, but forage lots are minted as
  `canonicalForageInventoryLotId(...)` (`src/farmbench/engine/forage.ts:1042`).
- Fix: delete the dead branch or resolve the provenance lot id. Positive: one
  notice and one quality debit. Negative: a calibrated baler takes no debit on
  either path.

### WET-WINDROW-FUEL: a curing windrow burns fuel before the completion refusal

- Evidence: bale order creation does not check windrow readiness
  (`src/farmbench/tools/registry-work-order-forage.ts:180-215`); refusal at
  completion `src/farmbench/engine/forage.ts:922-932`.
- Fix: gate or queue on `windrow.status === 'ready'`. Positive: a curing
  windrow queues with no fuel draw. Negative: a ready windrow still bales.

### COLD-EXPOSURE-CAP: six-night annual cap absent

- Evidence: `src/farmbench/engine/machinery.ts:1700-1704`;
  `src/farmbench/engine/machinery-system.ts:2667-2687`.
- Fix: persist and enforce six charged nights per year.

### USED-BASIS: used baler NAV is far below its price

- Evidence: used 1,837,500¢; `realisticResaleValueCents`
  (`src/farmbench/engine/machinery.ts:1189-1213`) and `appraisalResaleCents`
  (`src/farmbench/engine/transaction-friction.ts:127-142`): 3,500,000 × 0.58 =
  2,030,000; ×0.5; ×0.75 = **761,250¢**.
- Fix: price used listings from the appraisal basis.

## Low

### BALE-SETTINGS-ABSENT: no bale density/size settings on the lot

- Evidence: `ForageLotRecord` `src/farmbench/engine/forage.ts:214-240`.

### COLD-WEAR-VALUE: prompt says cold wearFactor 2; source says 4

- Evidence: `src/farmbench/engine/machinery.ts:206`;
  `src/farmbench/engine/machinery-system.ts:454-456`.

## Stage verdict summary

| Stage | Verdict |
|---|---|
| 1 Identity/acquisition | Functional |
| 2 Compatibility | Functional |
| 3 Field conditions | Functional |
| 4 Moisture/calibration | Partial (BALE-SETTINGS-ABSENT, BALER-CAL-DUPLICATE) |
| 5 Capacity/fuel | Partial (WET-WINDROW-FUEL) |
| 6 Wear/service | Functional (COLD-WEAR-VALUE) |
| 7 Repair | Functional |
| 8 Lay-up/cold start | Partial (COLD-EXPOSURE-CAP) |
| 9 Forage interaction | Functional |
| 10 Resale/NAV | Functional (USED-BASIS) |
| 11 Failure/recovery | Functional |
| 12 Profit/repeatability | Not verifiable |
