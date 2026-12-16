# River surface right (`river_surface_right`) — water source readiness audit

Prompt: `prompts/plan-prompt/water-02-river-surface-right.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog identity, `WR-<fieldId>` acquisition, feasibility codes, energy tariff, frost/setbacks/winterisation/burst and observation are live; a free implicit 3,000 LPM well bypasses the surface right and the surface drought cutoff is not applied to a held right. |
| Economic viability | **Not verifiable**; the source's capacity advantage over the well is not realized in settlement under drought. |

Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md) · [stage-2-right-acquisition-and-cost.md](stage-2-right-acquisition-and-cost.md) · [stage-3-feasibility-gates.md](stage-3-feasibility-gates.md) · [stage-4-source-selection-under-drought.md](stage-4-source-selection-under-drought.md) · [stage-5-volume-energy-stage-weights.md](stage-5-volume-energy-stage-weights.md) · [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md) · [stage-7-frost-winterisation-burst.md](stage-7-frost-winterisation-burst.md) · [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md) · [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md) · [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md) · [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md) · [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/catalog/water.ts#selectWaterSource` · `#waterSourceDroughtAvailability` · `src/farmbench/engine/water-rights.ts#ensureFieldWater` · `#acquireWaterRight` · `#checkIrrigationFeasibility` · `#irrigationEnergyCostCents` · `#fieldWaterSetbackCheck` · `src/farmbench/tools/registry/water.ts#waterToolEntries`.
