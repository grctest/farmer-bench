# Stage 6 — Payback

Question: does energy capital genuinely pay back over a season?

## Design intent

`lat.md/enterprise-economics.md` publishes payback and NAV-delta figures as decision aids for capital allocation.

## What works (source-verified)

- `energyPaybackYears` (`:374-377`) and `energyNavDeltaCentsPerAcre` (`:379-395`) return deterministic values from `ENERGY_ECONOMICS`, and `get_enterprise_status` publishes them (`diversification.ts:517-523`).

## What is broken / missing for an AI agent

- Both figures are static economics constants. They never read `lastSettledKwhGenerated` or `lastSettledConditionFactor` (`:870-871`), so a low-radiation, damaged or early-settled site still reports the advertised payback.
- There is no realized payback series the agent can compare against the forecast.

## How to fix

Add `realizedEnergyPaybackYears` and a condition-aware NAV delta computed from settled kWh, and publish both alongside the static advertised values.
