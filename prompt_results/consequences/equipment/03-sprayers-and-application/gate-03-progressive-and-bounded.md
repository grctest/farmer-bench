# Gate 3 — Progressive and bounded

**Gate verdict: PASS for efficacy, contamination, resistance, drift, wear and
hazard bounds; FAIL on the shared service full-heal.**

## Bounded quantities (source-verified)

| Quantity | Formula | Clamp |
|---|---|---|
| Sprayer over-apply | `UNCALIBRATED_SPRAY_OVERAPPLY_PCT = 0.15` | 15% |
| Overlap waste | `LAPSED_OVERLAP_WASTE_PCT = 0.075` without RTK | 7.5% |
| Sprayer fuel uplift | `UNCALIBRATED_SPRAYER_FUEL_UPLIFT_PCT = 0.05` | 5% |
| Contamination efficacy debit | `0.06 + U(0..0.08)` per hit, 45% hit | ≤ `CONTAMINATION_EFFICACY_CAP = 0.2` |
| Residue refusal threshold | > 0.1 | strict |
| Storage efficacy | halves every 180 days past expiry | ≥ 0.5 |
| Resistance | per same-mode pass + cross-field uplift | published accrual |
| Drift deposit | geometry-based deposition factor | ≥ exposure floor |
| Wear per tick | `min(5, hours × wearFactor × 0.1 × weather)` | 5 |
| Breakdown | [[src/farmbench/engine/machinery.ts#machineBreakdownProbability]] | 0.6 combined |
| Boom-spill records | capped 24 | bounded |

All settlement amounts are rounded integer cents; efficacy factors are rounded
to 1e-3 or 1e-4.

## Bounded-reset check

- **FAIL (shared F1):** `runScheduledMaintenance` heals the sprayer to condition
  100 and clears `outOfService` at the flat service fee
  ([[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]).
- Cleaning is bounded: it clears one machine's residue and that machine's
  contamination map, leaving other machines' field debits intact
  ([[src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer]]).

## Evidence

Source-verified. Seeded outcomes: **not re-probed**.
