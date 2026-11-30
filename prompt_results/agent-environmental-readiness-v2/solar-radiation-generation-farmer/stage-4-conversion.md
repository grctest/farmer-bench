# Stage 4 — Conversion (solar farmer)

Verdict: **Works** — conversion is a real state change.

## What works

- **[S]** `diversified-enterprises.ts#convertFieldToEnergy:559+` records the energy site on the field and as a structure (so NAV and forced-liquidation haircuts apply), stops crop development via the `energyUse` seam and posts decommissioning liability with balanced ledger entries (`:607-674`); `lat.md/enterprise-economics.md#Diversified enterprises` documents this.
- **[S]** Capacity is derived from `capacityKwPerAcre × acres` (`ENERGY_METER_PROFILES`), and structure condition is consulted at settlement through `energyCapacityFactor:120` (`:796`).
- **[S]** Tools `convert_field_to_energy`, `get_enterprise_status` and metered export are registered with hand-written and fallback schemas including `acres`; the lien gate (`diversification.ts#powerExportLienBlock`) blocks export before release.

## What is broken / missing for an AI agent

- **[S]** No conversion-stage gap specific to sunlight; the only adjacent defect is that the advertised `sell_power_export` opportunity names `settle_energy_contracts` (`profit-opportunities.ts:351-353`, `F-05`), which an agent may follow instead of metered export.

## Fix

Correct the opportunity's advertised tool id (`F-05`); no conversion change required.

## Evidence

[S] `src/farmbench/engine/diversified-enterprises.ts:120,559-674,796`, `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock`, `src/farmbench/engine/profit-opportunities.ts:351-353`, `lat.md/enterprise-economics.md#Diversified enterprises, #Final energy settlement guards`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Conversion'. Governing symbols re-verified in `src/`: `GENERATOR_REGISTRATION_KW`, `GENERATOR_REGISTRATION_FUEL_L`, `solarGddModifier`. Leading caveat: [High] the profit lens is a 1-day availability proxy, payback ignores metered output and mid-season calls settle a full year.
