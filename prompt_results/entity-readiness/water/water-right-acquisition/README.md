# Water-right acquisition and feasibility (`WR-<fieldId>`/`WELL-<fieldId>`) — audit

Prompt: `prompts/plan-prompt/water-03-water-right-acquisition.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — right pricing/expiry, feasibility codes and settlement are live; the free default right bypasses acquisition, re-purchase resets usage, and surface drought availability is not applied to a held right. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon. No probe; runtime **not re-probed**.

## Documents

[stage-1-identity-and-acquisition.md](stage-1-identity-and-acquisition.md) · [stage-2-right-acquisition-and-cost.md](stage-2-right-acquisition-and-cost.md) · [stage-3-feasibility-gates.md](stage-3-feasibility-gates.md) · [stage-4-source-selection-under-drought.md](stage-4-source-selection-under-drought.md) · [stage-5-volume-energy-stage-weights.md](stage-5-volume-energy-stage-weights.md) · [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md) · [stage-7-frost-winterisation-burst.md](stage-7-frost-winterisation-burst.md) · [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md) · [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md) · [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md) · [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md) · [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Anchors

`water-rights.ts#acquireWaterRight` · `#ensureFieldWater` · `#checkIrrigationFeasibility` · `#applyIrrigateCompletion` · `catalog/water.ts#selectWaterSource` · `tools/registry/water.ts#waterToolEntries`.
