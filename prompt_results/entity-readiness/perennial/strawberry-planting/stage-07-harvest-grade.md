# Stage 7 — Harvest and grade

**Result: fully functional.** Evidence: **source-verified** (no runtime probe). Persona: seed `1`, ruleset `realism_v1`, canonical opening, 365-day horizon (declared only).

## Complete trace

- **Public tool / action / schema.** `harvest_perennial_block` (tools/registry/perennial-blocks.ts:359–421), phase `M/A/E`, closed schema + required `fieldId`/`field_id`, 3 owner hours, run-seeded `context.seed` passed to the engine.
- **Handler → engine.** `harvestBlock` (`engine/perennial-blocks.ts:962–1118`). After the bearing and once-year gates (stage 5), it computes `qualityFactor = perennialBlockFactor(...)` and `yieldFactor = TRAINING_SYSTEM_FACTORS[trainingSystem].yieldFactor ?? 1` (1004–1007), then `quantityLb = max(1, round(acres × 14_000 × qualityFactor × yieldFactor))` (1008–1016) — a positive integer quantity.
- **Grade thresholds and factors.** `grade = qualityFactor >= 0.85 ? 'US No. 1' : >= 0.7 ? 'US No. 2' : 'sample'` (1017–1022); `gradeFactor = 1 / 0.85 / 0.65` respectively (1023–1024). For a well-pruned, unoverloaded strawberry block the base factor is ~0.917 before noise (source-derived), so US No. 1 is normally reachable; a missed prune (×0.85 → ~0.78) or overload yields US No. 2.
- **Lot mint.** `lotId = 'FRUIT-<fieldId>-<year>'` (1000), guarded by an inventory collision check (1001–1003) and the field-level harvest marker (1081–1088). Lot fields: `productId: block.cropId` (`strawberry`), `unit: 'lb'`, `valueCents`, `grade`, `fruitSaleBasis: FRUIT_INSTANT_SALE_BASIS` (1064–1080). Strawberry lots additionally carry `provisional`, `provisionalConstantId`, `provisionalHaircutPct`, `provisionalUnhaircutValueCents` (1072–1079) — the ST-F3 fix.
- **Value / haircut.** `unhaircutValueCents = round(quantityLb × 110 × gradeFactor)` (1025–1027); for the provisional profile `valueCents = max(1, round(unhaircutValueCents × (1 − haircutPct/100)))` with `haircutPct` from `SOURCE_REGISTER.tolerancePct = 50` (1054–1063, 217–231).
- **Yield history.** `recordBlockYield(state, fieldId, qualityFactor, clock)` with default `advisory = false` (1028, signature 648–654); the stored score is clamped to ≤1, duplicate-year real records are ignored (663–671), and the series is truncated to `MAX_BLOCK_YIELD_HISTORY = 4` (684, constant 261). `backfillSkippedYears` (≈916–959, called 1045–1049) marks bearing years with no harvest as `skipped: true`, excluded from the biennial mean and slot.
- **Observation.** Result data includes `quantityLb`, `unit`, `valueCents`, `grade`, instant-sale basis, `qualityFactor`, `trainingSystemYieldFactor`, `saleRedirect: ['sell_perennial_fruit']`, and the provisional object (1095–1116). `perennialBlockAlerts` emits `perennial:harvest:<fieldId>` when a bearing block has no real harvest after the thin window (1761–1782).

## Evidence matrix

| Gate | Verdict | Source evidence |
|---|---|---|
| Exposed | ✓ | Single registration; schema admits field alias; sale redirect disclosed. |
| Reachable | ✓ | Bearing block in `M/A/E`, 3 owner hours, no cash requirement. |
| Executed | ✓ | `harvestBlock` mints exactly one lot and records one non-advisory history row. |
| Effective | ✓ | Grade and value follow the persisted quality factor; no caller grade/price input exists. |
| Observable / recoverable | ✓ | `NOT_BEARING`/`ALREADY_HARVESTED`/`DUPLICATE_LOT` codes; harvest alert and status next-tool. |
| Settled / durable | ✓ | Lot enters inventory; field harvest marker and bounded history survive ticks/year boundary. |
| Repeatable / economical | △ | Next-year harvest works (history persists); economics provisional (stage 12). |

**Source-derived arithmetic (not a run).** On 40 ac, `open_center`, factor ≈0.90, grade US No. 1, haircut 50% → `quantityLb ≈ 504,000`, `unhaircut ≈ 55,440,000¢`, `valueCents ≈ 27,720,000¢`. With grade US No. 2, `valueCents ≈ 23,562,000¢`. These are recalculations from published constants, not a dispatcher result.
