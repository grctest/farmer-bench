# Stage 6 — Yield factor mechanics

## Scope

Verify every term of `perennialBlockFactor`: base
`0.25 + age/(bearingAgeYears×1.5)`; unpruned ×0.85; overload
`×(1 − min(0.25, (load−target)×0.005))`; biennial
`×(1 − biennialStrength=0.18)` only when last > mean over **non-advisory**
history; noise ×(0.97 + noise×0.03); clamp [0.6, 1.2]; round 1e-3. Confirm the
factor is consumed at settlement and persists on the block.

## Design intent (docs)

`lat.md/crops.md` L146–148: "perennialBlockFactor applies juvenile-age,
pruning, crop-load and biennial effects to quality, returning exactly 1 when no
block exists"; `harvestBlock` is the single settlement consumer for a pure
block and `perennialQualityFactorForField` exposes it in field status.

## Trace

`perennialBlockFactor` (`src/farmbench/engine/perennial-blocks.ts` L1465–1518):

| Term | Implementation | Line |
|---|---|---|
| No block → 1 | `if (block === undefined) return 1` | L1469–1470 |
| Base age term | `age = max(1, yearIndex − establishedYearIndex + 1)`; `0.25 + age / (bearingAgeYears × 1.5)` | L1474–1475 |
| Unpruned ×0.85 | `lastPruneSeasonStartYear !== careSeasonStartYear → factor *= 0.85` (wrap-safe) | L1476–1480 |
| Overload | `load > targetCropLoadPct → factor *= 1 − min(0.25, (load − target) × 0.005)` | L1483–1486 |
| Frost injury (extra) | `factor *= 1 − min(0.5, frostInjuryPct/100)` | L1489–1491 |
| Disease health (extra) | `factor *= perennialBlockHealthFactor(blockStandHealth01(block))` | L1494 |
| Biennial | non-advisory, non-skipped history, `length ≥ 2`, `last > mean → factor *= 1 − 0.18` | L1497–1504 |
| Noise | `rngPhaseCoordinate(yearIndex, 'night', 'perennial', field.id)`; `uniform(seed, 'agronomy.yield_noise', day, phase, 0)`; `× (0.97 + noise × 0.03)` | L1506–1510 |
| Clamp + round | `round(clamp(factor, 0.6, 1.2) × 1000) / 1000` | L1511 |

**Consumers:**

- `harvestBlock` calls `perennialBlockFactor(field, clock, seed)` (L1008) and
  uses the result for `quantityLb` and grade (L1012–1028).
- `agronomy.ts` multiplies `perennialBlockFactor(stampedField,
  completedClock, seed)` into annual `physicalQualityRaw` at L1880; for a pure
  block field there is no `CropStand`, so `harvestBlock` is the settlement
  consumer (as documented in `lat.md/crops.md` L148).
- `perennialQualityFactorForField` (L1835–1842) wraps the same function for the
  field-status tool; observability passes `context.seed`
  (`tools/registry/observability.ts` L615–624).
- Persistence: all factor inputs live on the persisted field/block state
  (`cropLoadPct`, `lastPruneSeasonStartYear`, `yieldHistory`,
  `frostInjuryPct`, `diseasePressurePct`); the factor itself is recomputed, not
  stored.

## Evidence matrix

| Term | Location | Evidence |
|---|---|---|
| Base 0.25 + age/(bearing×1.5) | L1474–1475 | source-verified |
| Unpruned ×0.85 | L1476–1480 | source-verified |
| Overload formula | L1483–1486 | source-verified |
| Biennial non-advisory history | L1497–1504; `recordBlockYield` L647–691 | source-verified |
| Noise 0.97–1.00 | L1506–1510 | source-verified |
| Clamp [0.6,1.2], round 1e-3 | L1511 | source-verified |
| Consumed at harvest settlement | L1008, L1012–1028 | source-verified |
| Consumed by `agronomy.ts` | `agronomy.ts` L1880 | source-verified |
| Persisted inputs on block | `field-state.ts` block shape; invariant check L582–596 | source-verified |

## Gate checklist

- Effective: PASS — every required term is implemented and reaches settlement.
- Observable: PASS — `perennialQualityFactor` and block card fields exposed.
- Deterministic: PASS — factor uses seed + clock + field id, no caller input.

## Outcome

**Functional**. No finding. Note the two extra modifiers (frost injury and
disease) are additive to the required terms and are documented in
`lat.md/crops.md` L150–152.

Evidence class: `source-verified`. Runtime: not re-probed.

