# Stage 6 — Export path

Unlike v1, an export settlement path now exists and is price-authoritative: state-metered kWh are valued at an engine tariff, posted to cash/other_income and the meter is reset. The practical limit is that the meter only fills from energy-contract settlement, so this path is unreachable for a farm without solar/wind capacity.

## What works

- `creditPowerExportMeter` (`src/farmbench/engine/power-system.ts:302-339`) adds bounded metered kWh to `PowerState.exportMeterKwh`; its sole caller credits 50% of metered energy-generation kWh (`src/farmbench/engine/diversified-enterprises.ts:744,766-811`). [[lat.md/enterprise-economics#Diversified enterprises]]
- `powerExportQuoteCents` (`:342-356`) derives `exportableKwh`, tariff and credit from state; `settlePowerExport` (`:359-439`) rejects empty meters with `NO_POWER_EXPORT`, posts a balanced `cash`/`other_income` ledger, resets the meter and records cumulative `exportedKwh`, `exportCreditCents`/`Total` and year/day stamps.
- Two reachable tools expose it: `sell_power_export` and `settle_power_export` (`src/farmbench/tools/registry/diversification.ts:168-244`), with the latter mapping `NO_POWER_EXPORT` to `NOTHING_TO_SETTLE` for a clearer result code. [[lat.md/tool-domains#Result codes]]

## What is broken or missing for an AI agent

- **F-01:** no other producer of export kWh exists, so a farm without an energy site always gets `NO_POWER_EXPORT`. There is no power-sold-vs-used meter for ordinary consumption.
- **F-09:** the kWh source (energy settlement) uses a weather seed that no runner writes, so export quantities are seed-independent.
- **F-05:** the tariff is a flat 8c/kWh constant unrelated to the 12c/kWh input anchor.
- **F-06:** two tool names do the same thing, and the observation slice advertises export on every farm.
- **F-07:** no `gridUp` precondition and no standing/NAV reconciliation in the result.

## How to fix

1. Decouple the export meter from energy sites and add a grid-up precondition.
2. Source the tariff from the catalog and expose buy/sell prices together.
3. Keep one canonical tool, gate the observation slice on a positive meter, and add a settlement ticket.

## Evidence

`src/farmbench/engine/power-system.ts:302-439`; `src/farmbench/engine/diversified-enterprises.ts:744,766-811`; `src/farmbench/tools/registry/diversification.ts:168-244`; `src/farmbench/engine/observe-views.ts:722-730`; [[lat.md/land-water#Farm utilities]] Probe unavailable (EIO), see F-10.
