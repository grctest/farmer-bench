# weed-tool ladder and resistance - FarmBench individual-entity readiness audit

Entity: the herbicide/weeder/hoe ladder and same-mode resistance. Prompt:
`prompts/plan-prompt/weed-03-weed-resistance.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: `resistanceFactorAfterSpray` (same-mode trip 2, underdose
  +0.15, tank-mix +0.05) has two production callers and the tool ladder is priced
  from state. The published multi-season `projectResistanceTrajectory` has no
  production caller, so no cross-season projection reaches settlement.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity and state | fully functional |
| 2 | Dynamics and live callers | fully functional |
| 3 | Advisory separation | partially functional |
| 4 | Control decision and economics | fully functional |
| 5 | Cross-season persistence | fully functional |
| 6 | Observation and alerts | fully functional |
| 7 | Failure modes and recovery | fully functional |
| 8 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`,
  `#RESISTANCE_SAME_MODE_TRIP` (2), `#RESISTANCE_UNDERDOSE_INCREMENT` (0.15).
- `src/farmbench/engine/agronomy.ts#fieldMoaResistance` and
  `src/farmbench/engine/spatial-nutrients-spray-health.ts` are the live consumers.
- `src/farmbench/engine/pests.ts#projectResistanceTrajectory` is the advisory
  multi-season projection with no production caller.
