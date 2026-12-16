# corn-soybean rotation seam - FarmBench individual-entity readiness audit

Seam: a corn year's nutrient draw and continuous-corn penalty handed to the next
soybean year as a legume credit. Prompt:
`prompts/plan-prompt/crops-18-corn-soybean-rotation-seam.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: field history is written once per crop year and bounded to
  four seasons; the continuous-corn 5/10/15% ladder is consumed by harvest; corn
  removal debits N/P/K and soybean banks its legume credit. The rotation
  establishment-quality helper has no production caller, and the flat credit is
  decoupled from the settled N balance.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | History write | fully functional |
| 2 | Continuous-corn penalty | fully functional |
| 3 | Rotation acceptance | partially functional |
| 4 | Nutrient hand-off | partially functional |
| 5 | Repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/field-history.ts#withFieldHistory` (bounded to the most
  recent four seasons), `#cropHistorySequence`, `#yearsSinceHistoryCrop`.
- `src/farmbench/engine/yield.ts#continuousCornYieldFactor` (5/10/15% ladder) and
  `#consecutiveCornSeasons`.
- `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`;
  `src/farmbench/engine/nutrient-demand.ts#cropNitrogenFixationFraction`;
  `src/farmbench/engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC.soybean` = 40.
