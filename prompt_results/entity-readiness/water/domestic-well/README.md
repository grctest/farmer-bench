# Domestic well (`domestic_well`) — water source readiness audit

Prompt: `prompts/plan-prompt/water-01-domestic-well.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog identity, right pricing, feasibility codes, energy math, frost/winterisation/burst seam and observation are live; a free implicit 3,000 LPM well/25 ML right outclasses the priced 150 LPM domestic well, and the surface drought cutoff is not applied to a held right. |
| Economic viability | **Not verifiable** and likely negative for this source while the implicit well exists. |

Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md) · [stage-2-right-acquisition-and-cost.md](stage-2-right-acquisition-and-cost.md) · [stage-3-feasibility-gates.md](stage-3-feasibility-gates.md) · [stage-4-source-selection-under-drought.md](stage-4-source-selection-under-drought.md) · [stage-5-volume-energy-stage-weights.md](stage-5-volume-energy-stage-weights.md) · [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md) · [stage-7-frost-winterisation-burst.md](stage-7-frost-winterisation-burst.md) · [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md) · [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md) · [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md) · [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md) · [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/catalog/water.ts#loadWaterCatalog` · `#waterSourceReliableFlowLpm` · `#waterSourceDroughtAvailability` · `#selectWaterSource` · `src/farmbench/engine/water-rights.ts#ensureFieldWater` · `#acquireWaterRight` · `#wellCapacityMm` · `#checkIrrigationFeasibility` · `#irrigationEnergyCostCents` · `#irrigationStageWeight` · `#winterisationStatus` · `#burstPipeOutcome` · `#fieldWaterSetbackCheck` · `#fieldWaterBudgetView` · `src/farmbench/tools/registry/water.ts#waterToolEntries`.
