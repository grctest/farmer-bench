# Weed-tool ladder and resistance - individual-entity readiness audit

Prompt: `prompts/plan-prompt/weed-03-weed-resistance.md`
Target: `prompt_results/entity-readiness/weeds/weed-resistance/`
Evidence base: **source-only**. No dispatcher probe, test suite or model provider was run.
Probe configuration reserved but **not executed**: seed `farmbench`, ruleset `realism_v1`, standard opening scenario, 365-day horizon. Runtime behavior is "not re-probed".

## Overall verdict

**Partially functional.**

The ladder and same-mode resistance are live: `WEED_TOOL_ECONOMICS`/`weedToolDecision` price and gate the tools (`application-constraints.ts` 911-968, 1620-1630), `resistanceFactorAfterSpray` (`application-constraints.ts` 1805-1826) is called by `agronomy.ts#fieldMoaResistance` (620-730) and by `spatial-nutrients-spray-health.ts` (861), resistance is recomputed from persisted work orders, gates spraying with `RESISTANCE_LIMIT` at 0.9 (`field-work-resistance.ts` 24, 33, 260-262), reduces spray efficacy in `fieldPestQuality`, is relieved by mechanical passes, and is disclosed by `scout_field` with alerts. One Medium gap (WR-01): the published multi-season projection `projectResistanceTrajectory` has no caller at all - the implementation note claiming it reaches settlement through `fieldMoaResistance` is contradicted by source. Two Low notes (WR-02, WR-03). Economics are **not established**; no fixed-seed run was performed.

## Stage matrix

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and state | Fully functional | [stage-1-identity-and-state.md](stage-1-identity-and-state.md) |
| 2 | Dynamics and live callers | Fully functional | [stage-2-dynamics-and-live-callers.md](stage-2-dynamics-and-live-callers.md) |
| 3 | Advisory separation | Partially functional | [stage-3-advisory-separation.md](stage-3-advisory-separation.md) |
| 4 | Control decision and economics | Fully functional | [stage-4-control-decision-and-economics.md](stage-4-control-decision-and-economics.md) |
| 5 | Cross-season persistence | Fully functional | [stage-5-cross-season-persistence.md](stage-5-cross-season-persistence.md) |
| 6 | Observation and alerts | Fully functional | [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) |
| 7 | Failure modes and recovery | Fully functional | [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md) |
| 8 | Profit, invariants and repeatability | Not established (economics); technically supported | [stage-8-profit-invariants-and-repeatability.md](stage-8-profit-invariants-and-repeatability.md) |

## Findings at a glance

| ID | Severity | Finding |
|---|---|---|
| WR-01 | Medium | `projectResistanceTrajectory` has no caller: the multi-season resistance projection never reaches a tool, observation or settlement, despite the current note that it reaches settlement via `fieldMoaResistance` (which calls `resistanceFactorAfterSpray` directly). |
| WR-02 | Low | `WeedResistanceStamp` is persisted on the field through a module augmentation (`crop-operations.ts` 150-164) and is not validated by any state invariant. |
| WR-03 | Low | Spray efficacy consumes resistance only up to 0.5 (`Math.min(0.5, resistance.resistance)`) while the spray gate blocks at 0.9, so the band 0.5..0.9 changes nothing until a hard block. |

Details and fixes: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
