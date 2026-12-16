# Pivot × water-right × field seam — audit

Prompt: `prompts/plan-prompt/water-07-pivot-irrigation-field-seam.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — machine service, feasibility gate, read-only budget view, zone settlement and settlement writer exist; feasibility can create/normalize water state, settlement does not re-check acreage, and the pivot has no NAV of its own. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon. No probe; runtime **not re-probed**.

## Documents

[stage-1-machine-authority.md](stage-1-machine-authority.md) · [stage-2-feasibility-gates.md](stage-2-feasibility-gates.md) · [stage-3-view-versus-writer.md](stage-3-view-versus-writer.md) · [stage-4-zone-settlement.md](stage-4-zone-settlement.md) · [stage-5-recovery-and-nav.md](stage-5-recovery-and-nav.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Anchors

`water-rights.ts#checkIrrigationFeasibility` · `#pivotUniformityFactor` · `#applyIrrigateCompletion` · `#fieldWaterBudgetView` · `variable-irrigation.ts#settleVariableIrrigation` · `water-operations.ts#servicePivot` · `#applyReplantFieldCompletion`.
