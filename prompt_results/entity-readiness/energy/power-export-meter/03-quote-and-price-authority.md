# 03 — Quote and price authority

**Stage verdict: functional for the tariff authority; one Low schema drift.**

## Evidence matrix — quote and price derivation

| Gate | Symbol / file | Evidence | Class |
|---|---|---|---|
| Quote reads the state meter | `powerExportQuoteCents`, `power-system.ts:700-726` | `exportableKwh = max(0, round(power.exportMeterKwh ?? 0))` | source-verified |
| Tariff is the published 8¢/kWh buy tariff | `catalogPowerPrices` (`power-system.ts:83-108`) | No live caller passes a catalog price; every live call uses the 8/8 fallback | source-verified |
| Integer kWh and cents | `powerExportQuoteCents:718-725` | `round` on kWh and on `kwh * tariff`; cents are safe integers | source-verified |
| Quote is state-derived, not fixed | `creditCents = round(exportableKwh * tariff.exportCentsPerKwh)` | Depends on `exportMeterKwh`; below/above-floor arithmetic below | source-verified (arithmetic) |
| Caller price/kWh ignored | `settlePowerExportTool`, `diversification.ts:126-170` | Calls `powerExportQuoteCents(state)` with no caller data; echoes `priceCents`, `tariffCentsPerKwh`, `exportKwh` in `ignoredArgs` | source-verified |
| Schema admits quantity/tariff args | fallback schema `sell_power_export: ['action','exportKwh','priceCents','tariffCentsPerKwh']`; exported provider schema has `action, exportKwh, tariffCentsPerKwh, …` | `priceCents` is dropped from the provider-facing property table (see F-PE-07) | source-verified (module-load schema introspection) |
| Boundary validation | `validateToolArgs` (`runner/tool-validation.ts:252-320`) | `priceCents`/`exportKwh`/`tariffCentsPerKwh` all validate `ok:true` (permissive domain validation schema); the handler never reads them for economics | source-verified (module-load introspection) |

## Source-derived arithmetic — below-floor vs above-floor season

Take a 10-acre solar site (`ENERGY_ECONOMICS.solar.capitalCentsPerAcre = 900_000`, `annualRevenueCentsPerAcre = 120_000`), `ENERGY_METER_PROFILES.solar = { capacityKwPerAcre: 12, performanceRatio: 0.8 }`, condition 100, installed in year 0 (operatingFraction 1).

- `capacityKw = 120`, `performanceRatio = 0.8`, `annualRevenueCents = 1_200_000`.
- **Above-floor**: `seasonSolarMj = 4_800` → `energyKwhForDay = 120 × 0.8 × 4_800 / 3.6 = 128_000 kWh` → `exportKwh = 64_000`, `contractedKwh = 64_000`.
  - Floor = `round(1_200_000 × 0.4 × (1 − 0.5)) = 240_000`.
  - Contracted revenue = `max(240_000, 64_000 × 8) = max(240_000, 512_000) = 512_000`.
  - Export quote = `64_000 × 8 = 512_000` cents.
- **Below-floor**: `seasonSolarMj = 1_500` → `128_000 × 1_500/4_800 = 40_000 kWh` → `exportKwh = 20_000`.
  - Contracted = `max(240_000, 20_000 × 8 = 160_000) = 240_000` (floor binds).
  - Export quote = `20_000 × 8 = 160_000` cents — still derived from the metered kWh, not the floor.
- **Zero-generation**: `kwhGenerated = 0`, `exportKwh = 0` → quote 0 → `settlePowerExport` returns `NO_POWER_EXPORT`; the contracted floor still pays `240_000`.

So the quote tracks the meter, not a constant, and the contracted floor never inflates the export quote.

## Complete trace

- **Tool**: `sell_power_export` (`diversification.ts:337-348`) and alias `settle_power_export` (`:349-360`), phase `M/A/E`.
- **Handler**: `settlePowerExportTool` → `powerExportQuoteCents(state)` → `settlePowerExport(state, state.clock)`.
- **Engine mutation**: cash/`other_income` posting at `quote.creditCents` with once key `power-export-settlement:<yearIndex>:<creditSequence>`.
- **Persisted state**: `exportCreditCents`, `exportCreditTotalCents`, `exportedKwh`, `lastExportDay`, `lastExportYearIndex`, `lastExportSequence`.
- **Observation**: `get_power_status.exportQuote` publishes `exportableKwh`, `tariffCentsPerKwh`, `buyCentsPerKwh`, `gridDown`, `creditCents`; `buildObservation` publishes `exportMeterKwh`, `exportTariffCentsPerKwh`, `exportCreditCents`, `exportGridDown`.
- **Ledger/NAV**: `postLedgerEntry` cash debit / `other_income` credit; receivable valued by `computeNav` (`scoring.ts:908-910`) at the same quote (while grid up).

## Finding

- **F-PE-07 (Low)** — `priceCents` is echoed by the handler but is not in the exported provider schema's property table (it is filtered out by `fallbackArgKeysFor`/`REJECTED_PRICE_ARG_KEYS`), so a schema-following model cannot know the name even though permissive validation accepts it.

