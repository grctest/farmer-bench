# Gate 3 — Progressive and bounded

**Gate verdict: PASS for seed error, population, depth, compaction and wear
bounds; FAIL on the service full-heal (shared with audit 01 F1).**

## Progressive, bounded quantities (source-verified)

| Quantity | Formula | Clamp |
|---|---|---|
| Planter population error | `UNCALIBRATED_SEED_ERROR_PCT = 0.12` when calibration overdue | 12% |
| Uneven-emergence penalty | `min(1, error²)` | 0..1 |
| Population yield factor | flat 0.9–1.1 ratio; low slope 0.6 floor 0.35; high slope 0.35 floor 0.6 | 0.35..1 |
| Planter depth factor | `max(0.35, 1 − |depth−optimal| × lossPerIn)`; `depth<0.25 in → 0.4` | 0.35..1 |
| Down-force factor | band 40–150 psi; wet >120 psi ×0.93; dry <40 psi ×0.95 | 0.85..1 |
| Seedbed establishment bonus | `quality × 0.08` only in worked year | ≤0.08 |
| Seed-lot establishment | germination × vigor × purity × storage × age × farm-saved × (1−contamination) | 0.4..1 |
| Compaction uplift | [[src/farmbench/engine/soil-grading.ts#compactionUplift]] | 0..0.25 |
| Wear per tick | `min(5, hours × wearFactor × 0.1 × weather)` | 5 points |
| Machine age at auction | floor hours/1000 or calendar years | age factor floor 0.4 |

Every value is a rounded finite number; the stand factor is clamped before it
reaches `yieldPotential`.

## Bounded-reset check

- **FAIL:** the shared Night service path restores condition to 100 and clears
  downtime at a flat fee (see audit 01 F1; same source
  [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]). It
  applies equally to planters, whose `engineHours` (null at open) become real
  hours after first use.
- Repair is bounded by caller gain and the 100 ceiling
  ([[src/farmbench/engine/machinery.ts#machineRepairQuote]]).

## Evidence

Source-verified. Seeded outcomes: **not re-probed**.
