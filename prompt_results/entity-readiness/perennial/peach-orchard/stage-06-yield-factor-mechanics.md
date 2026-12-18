# Stage 6 — Yield factor mechanics

**Verdict: fully functional.** Evidence class: `source-verified`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Factor is exposed read-only via `perennialQualityFactorForField` and the observation block view. |
| Reachable | Pass | Called on every agronomy tick for a block field with a stand, and at harvest for a pure block. |
| Executed | Pass | `#perennialBlockFactor` consumes every published term. |
| Effective | Pass | Factor multiplies harvested quantity, sets grade, and is stored in bounded history. |
| Observable | Pass | `qualityFactor`, `trainingSystemYieldFactor`, `cropLoadPct`, care stamps published. |
| Settled | Pass | Single settlement consumer `harvestBlock`; result recorded via `recordBlockYield`. |
| Repeatable | Pass | Deterministic `uniform(seed, ...)` noise; bounded, rounded output. |

## Complete trace

`perennialBlockFactor` (`engine/perennial-blocks.ts:1466–1515`), in order:

1. No block or unknown profile → exactly `1` (1471–1474).
2. Base `0.25 + age / (bearingAgeYears × 1.5)`, `age = max(1, yearIndex - establishedYearIndex + 1)` (1475–1476).
3. Unpruned: `factor *= 0.85` when last prune care-season ≠ current care-season (1477–1483).
4. Overload: `load = block.cropLoadPct ?? target`; if `load > target`,
   `factor *= 1 - min(0.25, (load - target) × 0.005)` (1484–1487).
5. Frost injury: `factor *= 1 - min(0.5, frostInjuryPct/100)` (1490–1493) — persisted by
   `recordBlockWinterInjury` / `winterInjuryStampedField`, cleared by paid prune.
6. Health: `factor *= perennialBlockHealthFactor(blockStandHealth01(block))` (1496).
7. Biennial: history filtered to `advisory !== true && skipped !== true`; with
   `biennialStrength > 0` and ≥2 entries, `last > mean` → `factor *= 1 - 0.12` for peach
   (1497–1505).
8. Noise: `rngPhaseCoordinate(yearIndex,'night','perennial',field.id)`;
   `uniform(seed,'agronomy.yield_noise',clock.day,phase,0)`;
   `factor *= 0.97 + noise × 0.03` (1506–1513).
9. Clamp `[0.6, 1.2]`, round to 1e-3 (1514).

### Callers

- `agronomy.ts:1845` multiplies `perennialBlockFactor(stampedField, clock, seed)` into the
  per-tick physical-quality product for fields that carry a stand; `agronomy.ts:1370–1375`
  and `2082–2088` stamp frost injury first so the factor reads the same persisted truth.
- `harvestBlock` (`perennial-blocks.ts:1004`) is the single settlement consumer for a pure
  block field (no annual `CropStand`), consistent with `lat.md/crops.md:148`.
- `perennialQualityFactorForField` (1611–1618) exposes the same factor for read paths and
  returns exactly 1 without a block.

### Persistence and history

- `recordBlockYield` (648–688) stores a bounded, non-negative score clamped to ≤1, marks
  advisory observations, and trims to `MAX_BLOCK_YIELD_HISTORY = 4` (261, 684).
- `recordBlockSkippedYear` (854–896) and `backfillSkippedYears` (932–959) keep gaps out of
  the biennial mean without fabricating yield; `boundedYieldHistory` (906–925) drops skip
  markers before evicting a real harvest.
- Invariants bound history length and score 0..1 (`invariants-extra.ts:539–543`).

### Note on "consumed in agronomy.ts"

The design docs explicitly state a pure block has no annual `CropStand`, so the agronomy
call site cannot reach the factor; harvest is the settlement consumer. Source confirms
this: every published term is consumed by `#perennialBlockFactor`, which is called from
`agronomy.ts` for stand-bearing fields and from `harvestBlock` for pure blocks. No term is
orphaned. Evidence class: source-verified; no runtime probe.
