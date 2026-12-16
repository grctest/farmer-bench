# corn_rootworm - FarmBench individual-entity readiness audit

Entity: `corn_rootworm` insect pest. Prompt: `prompts/plan-prompt/pest-01-corn-rootworm.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: the profile is registered with the published 10/30 C band,
  550 degree-days, 2,600c/ac treatment, 0.75 efficacy and 25% max loss; pressure
  flows through the live `advancePestPressure` path, loss settles at harvest and
  same-mode resistance is live. The degree-day band readout remains advisory.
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

- `src/farmbench/engine/pests.ts#PEST_PROFILES.corn_rootworm`: crops corn/corn_early,
  10/30 C, 550 DD, no wetness threshold, 2,600c/ac, 0.75 efficacy, 0.25 max loss,
  susceptible stages emergence/vegetative.
- `src/farmbench/engine/pests.ts#pestSettlementEconomics` prices the loss band at
  harvest; `#pestObservationAlerts` publishes the threshold alert.
- `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` is
  the live resistance path (`agronomy.ts#fieldMoaResistance`).
