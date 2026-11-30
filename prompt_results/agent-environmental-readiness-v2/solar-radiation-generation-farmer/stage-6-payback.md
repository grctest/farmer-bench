# Stage 6 — Payback (solar farmer)

Verdict: **Advertised-only** (`F-02`).

## What works

- **[S]** `get_enterprise_status` publishes `paybackYears: energyPaybackYears(technology)` and `navDeltaCents: energyNavDeltaCentsPerAcre(technology) * convertedAcres` (`diversified-enterprises.ts:697-698`), giving the agent a named payback figure.

## What is broken / missing for an AI agent

- **[S]** `F-02`: both helpers (`:374-395`) are pure functions of `ENERGY_ECONOMICS` constants. The metered results that settlement actually produces (`lastSettledKwhGenerated`, `lastSettledConditionFactor`; `:870-871`) are not inputs, so a damaged or low-irradiation site reports the same payback as a pristine one. **[R]** `energyPaybackYears('solar') === 7.5` is a constant-derived value.
- **[S]** No payback figure is recomputed at year end from realised cash.

## Fix

Add `realizedEnergyPaybackYears(state, technology)` using settled kWh and buy price, and a condition-aware NAV delta; publish both alongside the static plan figures with an explicit `basis: 'planned' | 'realized'`.

## Evidence

[S] `src/farmbench/engine/diversified-enterprises.ts:374-395,697-698,870-871`. [R] Node TS-strip probe of `energyPaybackYears('solar')`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Advertised-only (`F-02`)** against current source: stage 'Payback'. Governing symbols re-verified in `src/`: `GENERATOR_REGISTRATION_KW`, `GENERATOR_REGISTRATION_FUEL_L`, `solarGddModifier`. Leading caveat: [High] the profit lens is a 1-day availability proxy, payback ignores metered output and mid-season calls settle a full year.
