# sunflower_flowers - FarmBench individual-entity readiness audit

Entity: `sunflower_flowers` ("Ornamental/sunflower cut flowers").
Prompt: `prompts/plan-prompt/crops-17-ornamental-sunflower.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: a distinct crop id from the oilseed `sunflower`, 18,000 seeds/ac,
  three cuts, `flowering` maturity, bunch/stem units (5,400 bunch/ac at 900c/bunch),
  a boosted pollination response and the shared Sclerotinia host group are live.
  Rain/wind bloom damage, rotation-interval coverage and cooler linkage remain open.
- Economic viability: **not established**; the florist demand cap also applies.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity distinct from oilseed | fully functional |
| 2 | Site and soil | fully functional |
| 3 | Nutrition (stem basis) | fully functional |
| 4 | Weather, pollination, bloom gate | fully functional |
| 5 | Management practices | partially functional |
| 6 | Planting calendar | partially functional |
| 7 | Growth and monitoring | fully functional |
| 8 | Cut timing | fully functional |
| 9 | Cut execution, units, quality | fully functional |
| 10 | Sale economics | partially functional |
| 11 | Cold chain | partially functional |
| 12 | Unsellable output | fully functional |
| 13 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/sunflower_flowers.json`: 3 cuts, `flowering`
  maturity, 18,000 seeds/ac, 0.86 stand, ceiling 5,400 bunch/ac, 900c/bunch,
  N reference 95, `pollination_effect: fs25_boosted`.
- `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` maps both
  `sunflower` and `sunflower_flowers` to `sclerotinia`.
- `src/farmbench/engine/flower-contract.ts#FLOWER_CROP_IDS` is exactly
  `cut_flowers` and `sunflower_flowers`; the oilseed is rejected there.
