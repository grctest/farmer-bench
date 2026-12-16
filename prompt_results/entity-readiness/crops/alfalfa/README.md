# alfalfa - FarmBench individual-entity readiness audit

Entity: `alfalfa` ("Alfalfa (perennial forage)"). Prompt: `prompts/plan-prompt/crops-14-alfalfa.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: per-cut GDD basis, four harvest months [5,6,8,9], null N
  reference and credit, 17.5 lb/ac seed at the lowest 0.5 stand, 6 t/ac at
  15,000c/t, stand-age decay (-8%/yr, floor 0.65), establishment factor, grade
  bands and a hard wet-baling combustion refusal are live.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog, discovery | fully functional |
| 2 | Site and soil | fully functional |
| 3 | Nutrition | fully functional |
| 4 | Weather and climate | fully functional |
| 5 | Management practices | partially functional |
| 6 | Planting calendar | fully functional |
| 7 | Growth and monitoring | fully functional |
| 8 | Harvest timing | fully functional |
| 9 | Harvest execution and grading | fully functional |
| 10 | Sale economics | fully functional |
| 11 | Storage | fully functional |
| 12 | Unsellable output | fully functional |
| 13 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/alfalfa.json`: GDD 5/30/1,000 `per_cut`,
  harvest months [5,6,8,9], ceiling 6 t/ac, 15,000c/t, N reference and credit null,
  17.5 lb/ac, 0.5 stand, 25 L/ha.
- `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor`
  `clamp(1 - max(0, age-1) x 0.08, 0.65, 1)`; `#alfalfaForageQuality` grades
  US No.1 >=0.85 / US No.2 >=0.7 / sample.
- `src/farmbench/engine/forage.ts#WET_BALING_SEVERE_MOISTURE_PCT` and the
  `WET_BALING_COMBUSTION_RISK` refusal.
