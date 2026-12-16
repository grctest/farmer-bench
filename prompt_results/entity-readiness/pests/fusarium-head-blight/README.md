# fusarium_head_blight - FarmBench individual-entity readiness audit

Entity: `fusarium_head_blight` disease. Prompt: `prompts/plan-prompt/pest-05-fusarium-head-blight.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: profile registered at 5/30 C, 400 DD, 15-hour wetness,
  2,400c/ac, 0.6 efficacy and 30% max loss on winter wheat/barley; flowering-window
  pressure, harvest settlement, DON risk, spray alerts and resistance run. The
  degree-day band remains advisory.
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

- `src/farmbench/engine/pests.ts#PEST_PROFILES.fusarium_head_blight`: winter_wheat
  and barley, 5/30 C, 400 DD, 15 h wetness, 2,400c/ac, 0.6, 0.3, stage flowering.
- `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` ties fungicide timing to
  predicted flowering; `src/farmbench/engine/crop-quality.ts#donAdjustedMycotoxinRisk`
  is the DON authority.
