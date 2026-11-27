# Stage 6 — Payback

Question: does energy capital genuinely pay back over a season?

## Design intent

`lat.md/enterprise-economics.md#Diversified enterprises` frames these as "this-year profit enterprises with priced capital, labour and obligations". The prompt asks whether `energyPaybackYears` genuinely pays back over a season.

## What works (exposed + reachable + functional)

- `src/farmbench/engine/diversified-enterprises.ts#energyPaybackYears` (`:325-328`) returns 7.5 years for solar (900,000/120,000) and 8.75 for wind; `energyNavDeltaCentsPerAcre` (`:330-346`) returns a static per-acre NAV delta. Both are published by `get_enterprise_status` (`diversification.ts:353-362`) and by `convertFieldToEnergy`'s result data (`:648-649`).
- Because metered settlement can pay well above the contracted annual figure (probe: 121,776 cents for one solar acre vs the 120,000 contracted figure), the *realized* one-year cash yield can be near-par or above par, so the static payback figure is conservative rather than fatal.

## What is broken / missing for an AI agent

- `energyPaybackYears` is a **constant derived from `ENERGY_ECONOMICS`, not from metered output or structure condition**. An agent comparing the advertised 7.5-year payback with the settlement result has no engine-computed realized payback to plan against; the number ignores kWh, solar total, condition derating and the export meter.
- `energyNavDeltaCentsPerAcre` likewise ignores condition and solar; after a storm write-down the quoted NAV delta at conversion remains optimistic.
- No tool recomputes payback after settlement (`lastSettledKwhGenerated` is stored at `diversified-enterprises.ts:798` but never folded into a payback readout).

## How to fix

- Add `realizedEnergyPaybackYears(state)` that divides capital by `cash settled + export credits + condition-aware forward estimate`, and publish it in `get_enterprise_status` and settlement result data.
- Recompute `navDeltaCents` from the current structure condition/resale rather than the conversion-time constant.
