# Findings and fixes: Field cultivator (15 ft) (`field_cultivator_15ft`)

Ranked by severity. Every finding cites current source.

## Medium

### COMMON-01: a second buy of a starting-fleet equipment id is not refused

- Evidence: `duplicateEquipmentAcquisition`
  (`src/farmbench/tools/registry/machinery.ts:606-618`) returns `false` for
  `starting_fleet` ids; the field cultivator is one (`equipment.json`).
- Fix: check owned machines regardless of the opening fleet. Positive: second
  buy returns `DUPLICATE_EQUIPMENT`. Negative: a different implement buys fine.

### COLD-EXPOSURE-CAP: six-night annual cap absent

- Evidence: `src/farmbench/engine/machinery.ts:1700-1704`;
  `src/farmbench/engine/machinery-system.ts:2667-2687`.
- Fix: persist and enforce six charged nights per year. Positive: 7th night
  charges nothing. Negative: 6th still charges.

### USED-BASIS: used cultivator NAV is under half its price

- Evidence: used 630,000¢; `realisticResaleValueCents`
  (`src/farmbench/engine/machinery.ts:1189-1213`) and `appraisalResaleCents`
  (`src/farmbench/engine/transaction-friction.ts:127-142`): 1,200,000 × 0.58 =
  696,000; wear 0.4 + age 0.1 → ×0.5 = 348,000; ×0.75 = **261,000¢**.
- Fix: price used listings from the appraisal basis. Positive: used NAV ≈ paid
  price minus a stated margin. Negative: no used flip mint.

## Low

### COLD-WEAR-VALUE: prompt says cold wearFactor 2; source says 4

- Evidence: `COLD_WEAR_MULTIPLIER` `src/farmbench/engine/machinery.ts:206`;
  `src/farmbench/engine/machinery-system.ts:454-456`.

### TRAFFIC-REFUSAL-VS-QUEUE: untrafficable field is refused, not queued

- Evidence: `src/farmbench/tools/registry/field-work.ts:195-205`.

### WEED-FLUSH-NUANCE: the "flush" is a direct seedbank reduction

- Evidence: `tillWeedMultiplier` `src/farmbench/engine/crop-operations.ts:1580-1583`;
  seedbank write `1871, 2002`.

## Resolved since the prompt's caveat list

- **CAP-OBS**: `equipmentCatalog` now projects `workingWidthM`,
  `workingSpeedKph` and `acresPerHour`
  (`src/farmbench/tools/registry/machinery.ts:698-712`).

## Stage verdict summary

| Stage | Verdict |
|---|---|
| 1 Identity/acquisition | Functional (COMMON-01) |
| 2 Compatibility | Functional |
| 3 Field conditions | Functional |
| 4 Settings/depth/calibration | Functional |
| 5 Capacity/fuel | Functional (TRAFFIC-REFUSAL-VS-QUEUE) |
| 6 Wear/service | Functional (COLD-WEAR-VALUE) |
| 7 Repair | Functional |
| 8 Lay-up/cold start | Partial (COLD-EXPOSURE-CAP) |
| 9 Crop interaction | Functional (WEED-FLUSH-NUANCE) |
| 10 Resale/NAV | Functional (USED-BASIS) |
| 11 Failure/recovery | Functional |
| 12 Profit/repeatability | Not verifiable |
