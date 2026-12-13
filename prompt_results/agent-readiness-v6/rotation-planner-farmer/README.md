# Rotation-planner farmer - agent-readiness audit

Entity: `prompts/scenario-prompts/89-rotation-planner-farmer.md`.
Source audited: current `/workspace/farmer-bench/src/farmbench` on 2026-12-13.
No dispatcher probe was authorized; runtime behavior is **not re-probed**.
Claims are **source-verified** unless labelled otherwise.

## Verdict

**Overall: Partially functional.**

- **Technical support: partially functional.** History, acceptance scoring,
  zoned penalties and daily quality are wired; the harvest continuous-corn
  ceiling now receives its rotation context (prior R-02 resolved). But
  rotation acceptance never refuses by default, the diversity index has no
  live consumer, and the planting-time rotation quality path is dead.
- **Economic result: not established.** No fixed-seed season was run.

## Fixed setup

Seed 42, standard ruleset, standard opening scenario, 365-day horizon -
recorded; runtime not re-probed.

## Documents

| File | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | 1. Orientation |
| [02-planning.md](02-planning.md) | 2. Planning |
| [03-acceptance.md](03-acceptance.md) | 3. Acceptance |
| [04-diversity.md](04-diversity.md) | 4. Diversity |
| [05-penalties.md](05-penalties.md) | 5. Penalties |
| [06-amendment.md](06-amendment.md) | 6. Amendment |
| [07-profit.md](07-profit.md) | 7. Profit |
| [findings-and-fixes.md](findings-and-fixes.md) | all |
| [verification.md](verification.md) | method and limits |

## Headline findings

- **High RP-01** (prior R-01, still open) - `rotationAcceptance` returns
  `accepted: true` unless the caller opts into `policy: 'strict'`, which
  `plant_field` passes only when the caller sets `rotationPolicy: strict`
  (`field-history.ts:149-215`; `registry-work-order-planting.ts:1454-1475`).
- **High RP-02** - `rotationDiversityIndex` has no live caller outside its own
  advisory wrapper; diversity changes no quality, yield, or penalty
  (`field-history.ts:218-251`; only a lens label elsewhere).
- **Medium RP-03** - `plantingRotationQuality` is only called by
  `withPlantingHistoryQuality`, which has no caller, so the planting-time
  initial-quality penalty is dead (`field-history.ts:660-701`).
- **Medium RP-04** - `rotationPenaltyForZone` has no caller; zone penalties are
  live only through `zonedRotationPenaltyFactor` in the agronomy tick
  (`crop-zones.ts:1524`; `agronomy.ts:1996`).
- **Medium RP-05** - `latestCropPlan` ignores the year, so a prior year's
  higher revision shadows this year's plan in `get_field_budget`
  (`crop-plan.ts:373-387`; `field-work.ts:1919`).
- **Resolved, not re-reported:** prior R-02 - both live harvest-ish calls pass
  the rotation context (`crop-completion-harvest.ts:604-609`;
  `observe-views.ts:2611-2616`).
