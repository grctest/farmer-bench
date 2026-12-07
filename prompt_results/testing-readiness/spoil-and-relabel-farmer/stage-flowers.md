# Stage: flowers

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `flowerHarvestGrade` | yes | yes | harvest | yes | grade | per cut | yes |
| `advanceFlowerQuality` | yes | yes | Night | yes | grade/vase | per Night | yes |
| `FLOWER_GRADES` | yes | yes | ladder | yes | grade order | static | yes |
| value write-back | yes | yes | Night | **non-cumulative, capped** | valueCents | per Night | yes |

## Trace

- Tool/schema: `cut_flowers`/`sunflower_flowers` harvest and `hold_flowers` storage actions.
- Registration/availability: `flowerHarvestGrade` (`src/farmbench/engine/flower-quality.ts:55-79`) and `advanceFlowerQuality` (`flower-quality.ts:153-209`) are called from `advanceStoredCropQuality` for ornamental lots (`src/farmbench/engine/crop-quality.ts:1232-1320`).
- Handler: grade ladder is `FLOWER_GRADES` (`src/farmbench/engine/flower-contract.ts:33`); sale grade prefers the stamped lot grade and floors to `cull` (`flower-quality.ts:240-255`).
- Engine mutation: `advanceFlowerQuality` reduces remaining vase life, turgor and raises damage; it forces cull at zero vase life or 75% damage and downgrades at 65%/35% remaining (`flower-quality.ts:176-208`). It is monotone downward (`Math.max(index, …)`).
- Scheduler/Night caller: `advanceStoredCropQuality` is called from agronomy Night (`src/farmbench/engine/agronomy.ts:2139`).
- Persisted state/invariants: the flower snapshot is persisted on `storageQuality.flowerQuality`.
- Observation/alert: grade and vase-life readouts.
- Ledger/NAV: `valueCents` is reduced by `keep` (`crop-quality.ts:1305-1313`) and NAV sums `valueCents` (`src/farmbench/engine/scoring.ts:565-569`).

## Gap SPL-01: flower value loss is non-cumulative and capped

`targetLoss = clamp(max(0, afterIndex − beforeIndex) × 0.01, 0, 0.05)` and `appliedLoss = max(targetLoss, previousLoss)`, then `keep = (1 − appliedLoss)/(1 − previousLoss)` (`crop-quality.ts:1296-1305`). Each Night the delta is measured from the *current* grade, not from the harvest grade, and `max` never adds. After the first one-step downgrade the stored `storageLossPct` is already 0.01, so the next one-step downgrade yields `targetLoss = 0.01`, `appliedLoss = 0.01`, `keep = 1`: no further value loss. A lot that walks florist_a → b → c → cull keeps ~99% of its book value even though `GRADE_DISCOUNTS.cull` is 0.65 (`src/farmbench/engine/grade-discounts.ts:64`) and the sale path pays at most the grade-adjusted quote. Since NAV uses `valueCents`, the booked value survives physical decay.

## Gap SPL-03: documented initial vase days differ from realized

`lat.md/flowers.md:37` states 7 versus 9 vase days for cut flowers versus ornamental sunflowers. `evaluateFlowerQuality` computes `round(base × quality + 1 − damage × 0.04)` (`flower-quality.ts:113-120`), so at full quality it yields 8 and 10. The `+ 1` is undocumented.

## Evidence class

Source-verified (file:line). Runtime not re-probed.
