# Stage 6 - Yield and profit

Does a fixed-seed 365-day year reward keeping N out of loss pathways?

## Evidence

- `committed-artifact`: the published scripted-year reference is unprofitable
  on seeds 1-3 (`README.md`; `docs/reference/scripted-year-baseline.json`).
- `source-verified`: lost nitrate is a real pool loss, and the pool feeds
  `nutrientSufficiency` for crop quality (`lat.md/crops.md#Soil`) and the
  `environmentalQualityBreakdown` NAV bucket
  (`src/farmbench/engine/scoring.ts:613-661`). Keeping N in the root zone is
  therefore rewarded in both yield quality and NAV.
- `source-verified`: because denitrification and mineralization run four
  times per day and tile drainage can run at four times its design rate, the
  N budget the agent sees is not the N budget that settles; the sign of the
  net bias depends on the field (over-loss versus over-mineralization).
- `not re-probed`: no seed was run, so there is no measured profit delta
  between a loss-aware and a loss-blind N program.

## Verdict

Inconclusive. The coupling from N loss to yield and NAV exists, so the lens is
consequential, but the quarter-day scaling errors make the agent's plan
unreliable and the reference year is unprofitable. A fixed-seed comparison
should wait until findings H-1 and H-2 are fixed.
