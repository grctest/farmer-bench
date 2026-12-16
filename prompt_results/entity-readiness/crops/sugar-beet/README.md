# sugar_beet - FarmBench individual-entity readiness audit

Entity: `sugar_beet` ("Sugar beets"). Prompt: `prompts/plan-prompt/crops-13-sugar-beet.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: 55,000 seeds/ac at a 0.65 stand, 35 t/ac at 4,800c/t coop contract,
  1,550 GDD at a 4.4 C base, the split sugar/tare quality bands with a 0.75-1.2 value
  factor, clamp-condition decay and the crop-scoped `beet_defoliator_lifter` are live.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog, discovery | fully functional |
| 2 | Site and soil | fully functional |
| 3 | Nutrition | fully functional |
| 4 | Weather and climate | fully functional |
| 5 | Management practices | fully functional |
| 6 | Planting calendar | fully functional |
| 7 | Growth and monitoring | fully functional |
| 8 | Harvest timing | fully functional |
| 9 | Harvest execution and grading | fully functional |
| 10 | Sale economics | partially functional |
| 11 | Storage / clamp | partially functional |
| 12 | Unsellable output | fully functional |
| 13 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/sugar_beet.json`: 55,000 seeds/ac, 0.65 stand,
  ceiling 35 t/ac, 4,800c/t cooperative contract, N reference 150, flag `root_crop`.
- `src/farmbench/engine/crop-quality.ts#SUGAR_BEET_QUALITY_BANDS`: sugar 11-21%
  (base 16.5), tare 4-20% (base 6), value factor 0.75-1.2, US No.1 >=16% sugar and
  <=10% tare, US No.2 >=14% and <=14%.
- `src/farmbench/engine/crop-quality.ts#rootHoldingDays` falls back to 14 days with
  `unpublished: true` when the grain-handling profile has no root short-term hours.
- `src/farmbench/catalog/data/equipment.json` has `beet_defoliator_lifter`.
