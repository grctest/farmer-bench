# Stage 6 — Yield factor mechanics

**Result: fully functional.** Evidence: **source-verified** (no runtime probe). Persona: seed `1`, ruleset `realism_v1`, canonical opening, 365-day horizon (declared only).

## Complete trace

`perennialBlockFactor` (`src/farmbench/engine/perennial-blocks.ts:1466–1515`) is the single authority. Term-by-term verification:

| Term | Prompt expectation | Current source |
|---|---|---|
| No block | exactly 1 | `if (block === undefined) return 1` (1471–1472); unknown profile also 1 (1473–1474). |
| Juvenile age | `0.25 + age/(bearingAgeYears×1.5)` | `age = max(1, yearIndex − establishedYearIndex + 1)`, `factor = 0.25 + age/(profile.bearingAgeYears × 1.5)` (1475–1476). |
| Unpruned | ×0.85 | Same `careSeasonStartYear` identity as `pruneBlock`; mismatch → `factor *= 0.85` (1477–1483). |
| Overload | `×(1 − min(0.25, (load−target)×0.005))` | `load = block.cropLoadPct ?? target`; when `load > target`, exactly that expression (1484–1487). For strawberry target = 75. |
| Biennial | ×(1 − strength=0.05) only when last > mean over non-advisory history | `history = yieldHistory.filter(entry => !advisory && !skipped)` (1497–1499); if `biennialStrength > 0 && history.length >= 2` and `last > mean`, `factor *= 1 - profile.biennialStrength` (1500–1505). Strawberry `biennialStrength: 0.05`. |
| Noise | ×(0.97 + noise×0.03) | `uniform(seed, 'agronomy.yield_noise', clock.day, rngPhaseCoordinate(...field.id), 0)`, `factor *= 0.97 + noise * 0.03` (1506–1513). Seed comes from the run/context, not the caller. |
| Clamp / round | [0.6, 1.2], 1e-3 | `Math.round(max(0.6, min(1.2, factor)) * 1000) / 1000` (1514). |
| Extra terms | — | Persisted frost injury `×(1 − min(0.5, injuryPct/100))` (1490–1493) and `perennialBlockHealthFactor(blockStandHealth01(block))` (1494–1496), both cleared/recovered by paid prune or removal. |

- **Consumers.** `harvestBlock` calls `perennialBlockFactor(field, clock, seed)` (1004) and uses the result for `quantityLb` (1008–1015) and grade thresholds (1017–1024). `agronomy.ts:1845` multiplies it into the per-field `physicalQuality` pass; `perennialQualityFactorForField` (1611–1618) exposes it for pure blocks in field status (`tools/registry/observability.ts:578–581`). A dedicated block field has no annual `CropStand`, so `harvestBlock` is the settlement consumer — consistent with `lat.md/crops.md`.
- **Persistence.** The inputs (`cropLoadPct`, `lastPruneSeasonStartYear`, `frostInjuryPct`, `diseasePressurePct`, `yieldHistory`) are all persisted fields on the block; `recordBlockYield` writes bounded non-advisory scores (648–688, `slice(-MAX_BLOCK_YIELD_HISTORY=4)` at 684), and `recordBlockSkippedYear` (≈916–959) backfills skipped years as non-advisory-excluded history.
- **History honesty.** `recordBlockYield` clamps score to `min(1, round(score*100)/100)` (681) and refuses a duplicate of the same kind in a year (663–671); advisory observations set `advisory: true` (682) and are excluded from the biennial mean.

## Evidence matrix

| Gate | Verdict | Source evidence |
|---|---|---|
| Exposed | ✓ | Factor and its inputs exposed through `get_perennial_status`, `perennialBlockView`, `get_field_status`. |
| Reachable | ✓ | Every input arrives via registered tools (`establish`, `prune`, `thin`, `record_block_yield`, `harvest`). |
| Executed | ✓ | `harvestBlock` and `agronomy.ts` are live callers; no orphan helper. |
| Effective | ✓ | Quantity, grade and value change with the factor; history is bounded and non-advisory where required. |
| Observable / recoverable | ✓ | `qualityFactor` returned in harvest data (1104); block view shows load and health (1565–1580). |
| Settled / durable | ✓ | History and care stamps persist and validate at every tick (`invariants-extra.ts:530–547`). |
| Repeatable / economical | △ | Same factor applies on every cycle; economics provisional (stage 12). |

**No finding.** All prompt-listed terms are present and consumed; no caller-supplied identifier or factor bypasses the clamp.
