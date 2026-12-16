# weed seedbank - FarmBench individual-entity readiness audit

Entity: weed seedbank (0-1 soil state). Prompt:
`prompts/plan-prompt/weed-01-weed-seedbank.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: `advanceWeedSeedbank` grows the bank by `(escaped ? 0.06 : 0.01) x days`,
  drops it by `-0.18` on control and `-0.05 x days` under cover, clamps 0..1 and runs
  on the Night path in `agronomy.ts`. The weed-tool ladder is priced from state.
  `projectWeedSeedbank` is explicitly an advisory status reader.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity and state | fully functional |
| 2 | Dynamics and live callers | fully functional |
| 3 | Advisory separation | fully functional |
| 4 | Control decision and economics | fully functional |
| 5 | Cross-season persistence | fully functional |
| 6 | Observation and alerts | fully functional |
| 7 | Failure modes and recovery | fully functional |
| 8 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `#decayHerbicideCarryover`,
  `#projectWeedSeedbank`; bounded by `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState`
  to 0..1.
- `src/farmbench/engine/application-constraints.ts#weedToolDecision`,
  `#WEED_TOOL_ECONOMICS` (weeder 800c/0.4 h, hoe 1,400c/0.6 h, herbicide 2,800c/0.1 h).
