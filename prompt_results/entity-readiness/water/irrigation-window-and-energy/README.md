# Irrigation window, stage weights and energy — entity readiness audit

Prompt: `prompts/plan-prompt/water-04-irrigation-window-and-energy.md`.
Audit scope: current source at `/workspace/farmer-bench` (re-run; prior report in this folder treated as a historical lead only).
No source, test, catalog, config or `lat.md/` file was modified. No tests or dispatcher probe were run.

## Overall verdict

| Axis | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — the priced irrigation loop is live end to end (window advice → stage-weighted volume → catalog tariff → soil water and yield → ledger/NAV), but drought handling is not carried consistently to the held right and to every field-level advisory, and a free provisional right can bypass catalog source selection. |
| Economic viability | **Not verifiable** — energy at the published 0.9–1.8 kWh/ML and 10–12 ¢/kWh is a few dollars per season; it cannot drive a scheduling decision. A fixed-seed 365-day reconciliation was not run (no authorized probe). |

## Persona record (declared, not exercised)

- Seed: `1` (fixed; declared only — no seeded run performed)
- Ruleset: default
- Opening scenario: `standard`
- Horizon: 365 days / 1,460 ticks
- Runtime behavior: **not re-probed** (no operator authorization for a dispatcher probe). All conclusions are **source-verified** (or **historical** where explicitly noted). Committed artifacts were not used as proof of current behavior.

## Findings at a glance

| Severity | Count | IDs |
|---|---:|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 2 | IEW-01, WATER-A |
| Low | 2 | IEW-02, WF-01 |

See [findings-and-fixes.md](findings-and-fixes.md) for fixes, regression scenarios and the "Resolved since prior audit" subsection.

## Documents — one per section-3 stage

| # | Stage | Verdict |
|---:|---|---|
| 1 | [Identity and scheduling](stage-1-identity-and-scheduling.md) | Fully functional |
| 2 | [Right acquisition and cost](stage-2-right-acquisition-and-cost.md) | Partially functional |
| 3 | [Feasibility gates](stage-3-feasibility-gates.md) | Fully functional |
| 4 | [Source selection under drought](stage-4-source-selection-under-drought.md) | Partially functional |
| 5 | [Volume, energy and stage weights](stage-5-volume-energy-stage-weights.md) | Fully functional |
| 6 | [Yield effect and uniformity](stage-6-yield-effect-and-uniformity.md) | Fully functional |
| 7 | [Frost, winterisation and burst](stage-7-frost-winterisation-burst.md) | Fully functional |
| 8 | [Setbacks and environmental gates](stage-8-setbacks-and-environment.md) | Fully functional |
| 9 | [Drainage interaction](stage-9-drainage-interaction.md) | Fully functional |
| 10 | [Observation and alerts](stage-10-observation-and-alerts.md) | Partially functional |
| 11 | [Ledger, NAV and settlement](stage-11-ledger-nav-settlement.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](stage-12-profit-invariants-repeatability.md) | Partially functional (technical) / Not verifiable (economic) |

Support: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Anchor symbols (current source)

`catalog/water.ts#selectWaterSource` · `#waterSourceDroughtAvailability` · `#waterSourceCostCents` ·
`engine/water-rights.ts#IRRIGATION_STAGE_WEIGHTS` · `#irrigationStageWeight` · `#irrigationWindowAdvice` ·
`#irrigationVolumeLitres` · `#irrigationEnergyKwh` · `#irrigationEnergyCostCents` · `#wellCapacityMm` ·
`#checkIrrigationFeasibility` · `#acquireWaterRight` · `#ensureFieldWater` · `#applyIrrigateCompletion` ·
`#fieldWaterSetbackCheck` · `#fieldWaterBudgetView` · `engine/weather.ts#cropCoefficient` ·
`engine/soil.ts#waterStress` · `engine/agronomy.ts#etWaterQualityCounterfactual` ·
`engine/observe-alerts.ts#fieldDecisionProjection` · `tools/registry/water.ts#waterToolEntries` ·
`tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`.
