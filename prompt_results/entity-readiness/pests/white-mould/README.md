# white_mould - FarmBench individual-entity readiness audit

Entity: `white_mould` disease. Prompt: `prompts/plan-prompt/pest-04-white-mould.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: profile registered at 5/28 C, 380 DD, 16-hour wetness,
  2,800c/ac, 0.55 efficacy and 22% max loss on soybean; canopy/wetness pressure
  feeds the live path, Sclerotinia settlement runs in crop completion, and the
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

- `src/farmbench/engine/pests.ts#PEST_PROFILES.white_mould`: soybean, 5/28 C,
  380 DD, 16 h wetness, 2,800c/ac, 0.55, 0.22, flowering/grain_fill.
- `src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure` and
  `src/farmbench/engine/crop-completion-harvest.ts#sclerotiniaHarvestSettlement`.
