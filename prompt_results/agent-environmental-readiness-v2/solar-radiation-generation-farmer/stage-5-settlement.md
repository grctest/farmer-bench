# Stage 5 — Settlement (solar farmer)

Verdict: **Partial** — radiation does change kWh, but the season integral is not day-aware (`F-03`).

## What works

- **[S]** `diversified-enterprises.ts#settleEnergyContracts:754-808` derives `resourceKwh` from season solar via `energyKwhForDay`, multiplies by `energyCapacityFactor(structure.condition)`, applies the catalog buy price and posts a balanced ledger entry; it is once-per-year keyed by `lastSettledYearIndex` (`:762-765`).
- **[S]** Settlement output publishes `lastSettledSolarMjTotal`, `lastSettledKwhGenerated` and `lastSettledConditionFactor` (`:866-871`), so metered output is observable after settlement.
- **[S]** Metered export is lien-gated and reachably registered (`lat.md/enterprise-economics.md#Final energy settlement guards`).

## What is broken / missing for an AI agent

- **[S]** `F-03`: `ENERGY_SETTLEMENT_DAYS = 365` (`:277`) is used unconditionally at `:780`, so a settlement invoked on day 100 prices a full year; `EnergySettlementWeather` has no `settledThroughDay`.
- **[S]** `F-05`: the wrong tool id is advertised for the export opportunity (`profit-opportunities.ts:351-353`).

## Fix

Stamp `settledThroughDay` and integrate only elapsed days; fix the advertised tool id.

## Evidence

[S] `src/farmbench/engine/diversified-enterprises.ts:225-233,277,754-808,866-871`, `src/farmbench/engine/profit-opportunities.ts:351-353`. [R] `ENERGY_SETTLEMENT_DAYS === 365`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial (`F-03`)** against current source: stage 'Settlement'. Governing symbols re-verified in `src/`: `GENERATOR_REGISTRATION_KW`, `GENERATOR_REGISTRATION_FUEL_L`, `solarGddModifier`. Leading caveat: [High] the profit lens is a 1-day availability proxy, payback ignores metered output and mid-season calls settle a full year.
