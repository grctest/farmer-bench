# waterhemp - FarmBench individual-entity readiness audit

Entity: `waterhemp` weed pest. Prompt: `prompts/plan-prompt/pest-08-waterhemp.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: profile registered at 10/35 C, 250 DD, 1,800c/ac, 0.85
  efficacy and 30% max loss on corn/corn_early/soybean; the weed-tool ladder is
  priced from state (weeder 800c/0.4 h, hoe 1,400c/0.6 h, herbicide 2,800c/0.1 h),
  the seedbank and same-mode resistance are live, and harvest settlement applies
  the loss. The degree-day band remains advisory.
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

- `src/farmbench/engine/pests.ts#PEST_PROFILES.waterhemp`: corn/corn_early/soybean,
  10/35 C, 250 DD, 1,800c/ac, 0.85, 0.3.
- `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS` and
  `#weedToolDecision`; `src/farmbench/engine/soil.ts#advanceWeedSeedbank`;
  `#resistanceFactorAfterSpray`.
