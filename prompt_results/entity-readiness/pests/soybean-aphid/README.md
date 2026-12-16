# soybean_aphid - FarmBench individual-entity readiness audit

Entity: `soybean_aphid` insect pest. Prompt: `prompts/plan-prompt/pest-02-soybean-aphid.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: profile registered at 8/30 C, 420 DD, 2,200c/ac, 0.8 efficacy
  and 20% max loss; live pressure, harvest settlement, threshold alert, beneficial
  suppression and same-mode resistance exist. The degree-day band stays advisory.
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

- `src/farmbench/engine/pests.ts#PEST_PROFILES.soybean_aphid`: soybean, 8/30 C,
  420 DD, 2,200c/ac, 0.8, 0.2, stages vegetative/flowering.
- `src/farmbench/engine/beneficials.ts#beneficialSuppression` is the live
  beneficial seam on the same pressure.
