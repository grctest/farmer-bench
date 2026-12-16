# gray_leaf_spot - FarmBench individual-entity readiness audit

Entity: `gray_leaf_spot` disease. Prompt: `prompts/plan-prompt/pest-03-gray-leaf-spot.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: profile registered at 10/30 C, 480 DD, a 12-hour wetness
  threshold, 3,000c/ac, 0.65 efficacy and 18% max loss on corn/corn_early; leaf
  wetness feeds the live infection-pressure math; harvest settlement and alerts run.
  The degree-day band remains advisory.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity and profile | fully functional |
| 2 | Pressure and infection model | fully functional |
| 3 | Advisory-only separation | fully functional |
| 4 | Live settlement path | fully functional |
| 5 | Economic threshold and treatment | fully functional |
| 6 | Crop loss and quality | fully functional |
| 7 | Resistance across seasons | fully functional |
| 8 | Beneficial and wildlife interaction | fully functional |
| 9 | Observation and alerts | fully functional |
| 10 | Failure modes and recovery | fully functional |
| 11 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/pests.ts#PEST_PROFILES.gray_leaf_spot`: corn/corn_early,
  10/30 C, 480 DD, `leafWetnessThresholdHours: 12`, 3,000c/ac, 0.65, 0.18,
  stages vegetative/flowering/grain_fill.
- `src/farmbench/engine/pests.ts#leafWetnessHours` and
  `#diseaseInfectionPressure` are the pressure authorities.
