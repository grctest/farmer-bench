# Stage 4 — Conversion

Question: does converting a field to energy produce a real state change with capacity derived from sunlight?

## Design intent

`lat.md/enterprise-economics.md#Diversified enterprises`: conversion records a solar/wind site on the field and as a structure (NAV and forced-liquidation haircuts apply), stops crop development via `energyUse`, and records decommissioning liability.

## What works (source-verified)

- `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (`:559-708`) is a genuine mutation: it rejects cropped/already-converted fields (`:571-580`), caps site count (`:581-584`), checks affordability with staged-acre diagnostics (`:585-602`), posts capital and decommission-liability ledger pairs (`:607-632`), writes `field.energyUse` (`:648-656`), appends a `StructureState` at condition 100 with resale basis (`:663-673`) and stores the `EnergySite` with `capacityKw = acres * capacityKwPerAcre` and `performanceRatio` from `ENERGY_METER_PROFILES` (`:633-647`, table `:92-100`).
- `ENERGY_METER_PROFILES.solar` is 12 kW/acre with PR 0.8 (`:98`); those values feed settlement at `:789-800`.
- Tool exposure: `src/farmbench/tools/registry/diversification.ts` registers `convert_field_to_energy` at order 131, domain `markets`, phase `M/A/E` (`:132-201`). Its **hand-written** schema includes `technology`, `fieldId`/`field_id`, `acres` and `dry_run` (`:143-171`), so staged conversion is reachable despite the generated fallback key omitting `acres` (`input-schema-fallbacks.json:tools.convert_field_to_energy`).
- The `energyUse` seam is consumed by agronomy (`lat.md/enterprise-economics.md`; `src/farmbench/engine/agronomy.ts`), so conversion is not notice-only.

## What is broken / missing for an AI agent

- `capacityKw` is frozen at installation; structure damage is applied only at settlement through `energyCapacityFactor` (`diversified-enterprises.ts:796`). `get_enterprise_status` publishes `conditionFactor` but not an `effectiveCapacityKw` (`diversification.ts:540-563`), so an agent cannot read derated live capacity directly.
- The tool returns `paybackYears` and `navDeltaCents` from static constants (`diversified-enterprises.ts:697-698`), not from the just-installed metered configuration.

## How to fix

- Derive and publish `effectiveCapacityKw = capacityKw * energyCapacityFactor(condition)` on the status row and in conversion result data.
- Return a metered payback estimate using `energyKwhForDay` and the published tariff.
