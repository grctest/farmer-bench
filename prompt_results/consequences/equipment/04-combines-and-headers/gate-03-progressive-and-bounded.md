# Gate 3 — Progressive and bounded

**Gate verdict: PASS for harvest loss/dockage/damage bounds; FAIL on the shared service full-heal and on the tank counter cap.**

## Bounded quantities (source-verified)

| Quantity | Formula | Clamp |
|---|---|---|
| Rotor loss from settings | speed > 7 kph: `(speed−7)×0.9`, > 10 adds `(speed−10)×1.2`; fan/rotor/sieve penalties | 0..25% |
| Cracked grain | tight concave, high fan/rotor | 0..0.5 |
| Dockage | `round(price × cracked × 0.5)` | price-scaled |
| Lodging loss | `min(6, lodged × 0.08)` | 6%
| Header mismatch | 18% field loss + 5% dockage | fixed |
| Base rotor loss | 2% when combine calibration overdue | 2% |
| Moisture-coupled loss | [[src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct]] | published band |
| Stone damage | probability by stone load; 8,500c × stones + 1–6 condition points | bounded |
| Rock ingestion | 25,000c + 2 days | fixed |
| Header break hazard | [[src/farmbench/engine/machinery.ts#headerBreakageHazard]] | 0.25 |
| Wear | `min(5, hours × wearFactor × 0.1 × weather)` | 5 |

## Bounded-reset check

- **FAIL (shared F1):** `runScheduledMaintenance` restores condition 100 and
  clears `outOfService` at a flat fee
  ([[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]).
- **FAIL (P4-02):** the tank counter is capped at capacity, but the minted lot is
  not; the cap is a truncation of the counter, not a bounded loss of grain.

## Evidence

Source-verified. Seeded outcomes: **not re-probed**.
