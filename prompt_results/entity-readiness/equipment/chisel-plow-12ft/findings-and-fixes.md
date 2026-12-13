# Findings and fixes: Chisel plow (12 ft) (`chisel_plow_12ft`)

Ranked by severity. Every finding cites current source.

## Medium

### COMMON-01: a second buy of a starting-fleet equipment id is not refused

- Evidence: `duplicateEquipmentAcquisition`
  (`src/farmbench/tools/registry/machinery.ts:606-618`) returns `false` when the
  id appears in `starting_fleet`; the chisel plow does (`equipment.json`).
- Impact: two fleet units share one `equipmentId`; capacity, calibration and
  wear then apply per machine while the catalog identity is ambiguous.
- Fix: check owned machines regardless of the opening fleet, or document the
  duplicate as deliberate. Positive: a second chisel-plow buy returns
  `DUPLICATE_EQUIPMENT`. Negative: buying a different implement still succeeds.

### COLD-EXPOSURE-CAP: six-night annual cap absent

- Evidence: 8%/night cap `src/farmbench/engine/machinery.ts:1700-1704`; decay
  with no yearly cap `src/farmbench/engine/machinery-system.ts:2667-2687`.
- Fix: persist and enforce six charged nights per year. Positive: the 7th
  freezing night charges nothing. Negative: the 6th still charges.

### USED-BASIS: used plow NAV is under half its price

- Evidence: used 735,000¢; `realisticResaleValueCents`
  (`src/farmbench/engine/machinery.ts:1189-1213`) and `appraisalResaleCents`
  (`src/farmbench/engine/transaction-friction.ts:127-142`): 1,400,000 × 0.58 =
  812,000; wear 0.4 + age 0.1 → ×0.5 = 406,000; ×0.75 = **304,500¢**.
- Fix: price used listings from the appraisal basis. Positive: used NAV ≈ paid
  price minus a stated margin. Negative: a used flip cannot mint NAV.

## Low

### COLD-WEAR-VALUE: prompt says cold wearFactor 2; source says 4

- Evidence: `COLD_WEAR_MULTIPLIER` `src/farmbench/engine/machinery.ts:206`;
  applied `src/farmbench/engine/machinery-system.ts:454-456`.

### TRAFFIC-REFUSAL-VS-QUEUE: untrafficable field is refused, not queued

- Evidence: `src/farmbench/tools/registry/field-work.ts:195-205`.

### RESIDUE-HISTORY-NUANCE: residue is field state, not field history

- Evidence: `src/farmbench/engine/crop-operations.ts:1965, 2008` vs
  `src/farmbench/engine/field-history.ts`.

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
| 9 Crop interaction | Functional (RESIDUE-HISTORY-NUANCE) |
| 10 Resale/NAV | Functional (USED-BASIS) |
| 11 Failure/recovery | Functional |
| 12 Profit/repeatability | Not verifiable |
