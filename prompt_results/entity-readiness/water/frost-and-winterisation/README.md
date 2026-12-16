# Frost protection, winterisation and burst pipe — audit

Prompt: `prompts/plan-prompt/water-05-frost-and-winterisation.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — frost hardiness/gate, priced protection, day-280 winterisation, seeded burst, 65,000¢ repair and 21-day window are live and gated; the winterisation alert fires on dryland fields, the harvest frost gate has no caller, and an active burst has no proactive alert. |
| Economic viability | **Not verifiable**; priced protection/winterisation vs burst is internally coherent (6k + 18k vs 65k) but no fixed-seed evidence exists. |

Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon. No probe; runtime **not re-probed**.

## Documents

[stage-1-identity-and-hazard-state.md](stage-1-identity-and-hazard-state.md) · [stage-2-right-acquisition-and-cost.md](stage-2-right-acquisition-and-cost.md) · [stage-3-feasibility-gates.md](stage-3-feasibility-gates.md) · [stage-4-source-selection-under-drought.md](stage-4-source-selection-under-drought.md) · [stage-5-volume-energy-stage-weights.md](stage-5-volume-energy-stage-weights.md) · [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md) · [stage-7-frost-winterisation-burst.md](stage-7-frost-winterisation-burst.md) · [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md) · [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md) · [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md) · [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md) · [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Anchors

`water-rights.ts#frostPlantingGate` · `#frostProtectionOutcome` · `#winterisationStatus` · `#burstPipeOutcome` · `#pipeBurstIrrigationGate` · `#applyBurstToField` · `#clearBurstFromField` · `#FROST_CROP_HARDINESS_C` · `#FROST_TENDER_CROPS` · `water-operations.ts#frostHarvestGateForField` · `#MAX_FROST_ARMS_PER_NIGHT` · `#applyWinteriseCompletion`.
