# Irrigation window, stage weights and energy — audit

Prompt: `prompts/plan-prompt/water-04-irrigation-window-and-energy.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — stage-weighted window advice, volume, energy tariff, soil-water settlement and uniformity are live; the surface drought cut is not applied to a held right, a free default well bypasses the source choice, and energy is economically negligible. |
| Economic viability | **Not verifiable**; energy alone is too small to drive a decision. |

Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon. No probe; runtime **not re-probed**.

## Documents

[stage-1-identity-and-scheduling.md](stage-1-identity-and-scheduling.md) · [stage-2-right-acquisition-and-cost.md](stage-2-right-acquisition-and-cost.md) · [stage-3-feasibility-gates.md](stage-3-feasibility-gates.md) · [stage-4-source-selection-under-drought.md](stage-4-source-selection-under-drought.md) · [stage-5-volume-energy-stage-weights.md](stage-5-volume-energy-stage-weights.md) · [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md) · [stage-7-frost-winterisation-burst.md](stage-7-frost-winterisation-burst.md) · [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md) · [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md) · [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md) · [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md) · [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Anchors

`water-rights.ts#IRRIGATION_STAGE_WEIGHTS` · `#irrigationStageWeight` · `#irrigationWindowAdvice` · `#irrigationVolumeLitres` · `#irrigationEnergyCostCents` · `weather.ts#cropCoefficient` · `agronomy.ts#etWaterQualityCounterfactual`.
