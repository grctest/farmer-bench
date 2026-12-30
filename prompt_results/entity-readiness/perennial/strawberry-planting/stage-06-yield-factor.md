# Stage 6 — Yield factor mechanics

## Scope

Verify `perennialBlockFactor`: base `0.25 + age/(bearingAgeYears×1.5)`;
unpruned ×0.85; overload `×(1 − min(0.25, (load−target)×0.005))`; biennial
`×(1 − biennialStrength=0.05)` only when last > mean over **non-advisory**
history; noise ×(0.97 + noise×0.03); clamp [0.6, 1.2]; round 1e-3. Confirm every
term is consumed in `agronomy.ts` and persists on the block.

## Design intent (docs)

`lat.md/crops.md` L148: "`perennialBlockFactor` applies juvenile-age, pruning,
crop-load and biennial effects to quality, returning exactly 1 when no block
exists"; `harvestBlock` is the single settlement consumer, and
`perennialQualityFactorForField` exposes the same factor for pure blocks.

## Trace

- **Symbol:** `perennialBlockFactor(field, clock, seed)` in
  `src/farmbench/engine/perennial-blocks.ts` L1465–1521.
- **Formula (verified line by line):**
  - `age = Math.max(1, yearIndex − establishedYearIndex + 1)` (L1469);
  - `factor = 0.25 + age / (profile.bearingAgeYears * 1.5)` (L1470);
  - unpruned season check → `factor *= 0.85` (L1472–1482);
  - `load = block.cropLoadPct ?? profile.targetCropLoadPct`; if `load > target`
    → `factor *= 1 − Math.min(0.25, (load − target) * 0.005)` (L1484–1489);
  - persisted `frostInjuryPct` → `factor *= 1 − Math.min(0.5, injury/100)`
    (L1490–1495);
  - persisted disease via `perennialBlockHealthFactor(blockStandHealth01(block))`
    (L1498);
  - biennial: history filtered to `advisory !== true && skipped !== true`; if
    `history.length >= 2` and `last > mean` → `factor *= 1 − biennialStrength`
    (0.05 for strawberry) (L1500–1508);
  - seeded noise: `rngPhaseCoordinate(...)` + `uniform(seed, 'agronomy.yield_noise',
    clock.day, phase, 0)` → `factor *= 0.97 + noise * 0.03` (L1509–1517);
  - `Math.round(Math.max(0.6, Math.min(1.2, factor)) * 1000) / 1000` (L1518).
- **Consumers:** `harvestBlock` L1003 (`qualityFactor = perennialBlockFactor`);
  `perennialQualityFactorForField` L1835–1843; `agronomy.ts` L1880 multiplies
  into `physicalQualityRaw` for annual-stand fields that also carry a block
  (`stampedField`), and `agronomy.ts` L1402 stamps winter injury with
  `winterInjuryStampedField`. A pure block has no annual `cropStand`, so
  `harvestBlock` is its settlement consumer (`lat.md/crops.md` L148).
- **Persistence on the block:** terms live on `PerennialBlockState`
  (`lastPruneSeasonStartYear`, `cropLoadPct`, `frostInjuryPct`,
  `diseasePressurePct`, `yieldHistory`, module augmentation L32–91).
- **Biennial history honesty:** `recordBlockYield` L647–693 stores the score
  clamped to [0,1]; `record_block_yield` tool stores advisory-only rows
  (L471–531); `perennialBlockFactor` excludes advisory and skipped rows.
- **Bounded history:** `MAX_BLOCK_YIELD_HISTORY = 4` (L260), applied in
  `recordBlockYield` (slice(-4)) and `boundedYieldHistory` (L905–929).

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Age base `0.25 + age/(bearingAgeYears×1.5)` | L1469–1470 | source-verified |
| Unpruned ×0.85 | L1472–1482 | source-verified |
| Overload term and 0.25 cap | L1484–1489 | source-verified |
| Biennial only over non-advisory/skipped, strength 0.05 | L1500–1508; profile L190 | source-verified |
| Noise 0.97–1.0 | L1509–1517 | source-verified |
| Clamp 0.6–1.2, round 1e-3 | L1518 | source-verified |
| Consumed by harvest and agronomy | L1003; `agronomy.ts` L1880 | source-verified |
| Terms persist on block | `field-state` L302–313 + augmentation | source-verified |
| History bounded to 4; advisory excluded | L260, L647–693, L905–929 | source-verified |

## Gate checklist

- Exposed: PASS (internal helper, consumed by public tools).
- Reachable: PASS.
- Executed: PASS — pure computation on persisted block fields.
- Effective: PASS — factor drives harvest quantity, grade and value.
- Observable: PASS — `perennialBlockView` exposes `netBookValueCents`,
  `standHealthPct`, `frostInjuryPct`; `perennialQualityFactorForField` is
  exposed in `observability.ts` L615.
- Dead term: disease health term has no in-season writer → **F-02**.

## Outcome

**Partially functional.** Every named term is present and consumed, but the
disease term can only be reached via a diseased replant predecessor because
`recordBlockDiseasePressure` has no production caller (F-02). Evidence class:
`source-verified`. Runtime: not re-probed.

