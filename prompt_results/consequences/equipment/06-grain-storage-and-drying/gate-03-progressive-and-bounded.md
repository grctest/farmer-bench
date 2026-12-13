# Gate 3 — Progressive and bounded

**Gate verdict: PASS for shrink/heating/spoilage/dust bounds; FAIL where the cleanup reset is unreachable.**

## Bounded quantities (source-verified)

| Quantity | Formula / cap | Clamp |
|---|---|---|
| Wet-bin spoilage | `WET_BIN_SPOILAGE_RATE_PER_HOUR = 0.001` × hours × prep | bounded by quantity |
| Night shrink | [[src/farmbench/engine/drying.ts#grainNightShrinkLoss]] | ≤ lot quantity |
| Heating loss | `SILO_HEATING_LOSS_RATE_PER_DAY = 0.002` × prep | bounded |
| Bin-mixing spread | `BIN_MOISTURE_SPREAD_LIMIT_PCT = 2`; spoilage share from spread | bounded |
| Pest population | 0..100; growth 2/night (+2 wet) | 100 |
| Dust load | 0..100; refusal ≥ 60; explosion chance `min(0.05, 0.01 + (dust−60)×0.002)` | 0.05 |
| Explosion condition loss | 5..25 points | 25 |
| Explosion lot loss | `0.02 + dust/1000` | 0.1 |
| Explosion liability | 25,000c | fixed |
| Drying capacity | 500 bu/h; `MAX_DRYER_BUSHELS_PER_CALL` | per call |
| Heat damage share | `heat × wetness × hours × 0.05` | 0..1 |
| Failed-bin spoilage step | `FAILED_BIN_SPOILAGE_STEP` | step |

All quantities and cents are bounded and rounded; no unbounded integer was found.

## Bounded-reset check

- **FAIL (P6-01):** the only dust-sweep reset (`cleanStorageStructure`) has no caller, so once dust reaches refusal it never falls; the 25% sweep credit cannot be earned.
- Drying reset is bounded and paid: moisture removal clears the wet clock and the recorded storage-loss share (`dryGrainLot`).
- Prep stamps expire after `BIN_PREP_FRESH_DAYS = 180`.

## Evidence

Source-verified. Seeded outcomes: **not re-probed**.
