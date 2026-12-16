# potato_late_blight - FarmBench individual-entity readiness audit

Entity: `potato_late_blight` disease. Prompt: `prompts/plan-prompt/pest-06-potato-late-blight.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: profile registered at 7.2/29 C, 320 DD, 10-hour wetness,
  4,200c/ac, 0.7 efficacy and 50% max loss on potato; the first-match pressure path
  deterministically resolves late blight before the provisional PVY/blackleg rows;
  harvest settlement, blight pressure on grade, alerts and resistance run. The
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

- `src/farmbench/engine/pests.ts#PEST_PROFILES.potato_late_blight`: potato, 7.2/29 C,
  320 DD, 10 h wetness, 4,200c/ac, 0.7, 0.5, stages vegetative/flowering/grain_fill.
- Profile-selection loop skips profiles whose `cropIds` do not include the crop and
  skips provisional profiles unless `includeProvisional`; late blight is declared
  before the provisional rows, so it wins first match.
- `src/farmbench/engine/crop-quality.ts#potatoBlightPressure` and
  `#potatoBlightQuality` price the aftermath.
