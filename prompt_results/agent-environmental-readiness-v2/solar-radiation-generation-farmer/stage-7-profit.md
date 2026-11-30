# Stage 7 — Profit (solar farmer)

Verdict: **Unproven** — no 365-day high-vs-low radiation cash comparison is published (`F-01`).

## What works

- **[C]** `docs/reference/scripted-year-baseline.json` publishes seeds 1–3 over 365 days and a passing solar lens row (seed 3, `deltaCents: 1320000`); the harness recomputes and checks these values (`scripts/check-reference-year.ts:237-244`).
- **[S]** The engine is capable of the comparison: settlement consumes a real solar series and publishes kWh/cash (`diversified-enterprises.ts:754-808,866-871`).

## What is broken / missing for an AI agent

- **[S]/[C]** `F-01`: the committed solar lens is `powerLens` (`lifecycle-drivers-environmental.ts:922-928`) patching `availabilityFactor` between 1 and 0.5; `runLensCounterfactual` defaults to one day (`scenario-library.ts:795`) because this spec has no `horizonDays`. The NAV delta is a proxy patch, not settled electron revenue across a season.
- **[S]** No script passes a 365-day override for this lens (`runAllLensCounterfactuals:832-840`).

## Fix

Add a `solar_year` driver calling `convert_field_to_energy` and `settle_energy_contracts` on seeds 1/2/3 over 365 days with regime-varying solar, publishing realised settlement cash and payback; mark the existing row `proxy: true`.

## Evidence

[C] `docs/reference/scripted-year-baseline.json` lens rows, `scripts/reference-year.ts:25`. [S] `src/farmbench/runner/lifecycle-drivers-environmental.ts:922-928`, `src/farmbench/runner/scenario-library.ts:789-840`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Unproven (`F-01`)** against current source: stage 'Profit'. Governing symbols re-verified in `src/`: `GENERATOR_REGISTRATION_KW`, `GENERATOR_REGISTRATION_FUEL_L`, `solarGddModifier`. Leading caveat: [High] the profit lens is a 1-day availability proxy, payback ignores metered output and mid-season calls settle a full year.
