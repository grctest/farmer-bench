# 01 — Identity and metering authority

**Stage verdict: partially functional** (identity and constants are correct; one observation surface is incomplete).

The export meter is not a purchasable asset and not a field-conversion technology. It is a state field on the optional power seam, priced by published tariff constants and settled through one engine function.

## What the design docs require

- `lat.md/enterprise-economics.md#Diversified enterprises` — `ENERGY_TECHNOLOGIES` lists solar and wind field conversion; `settleEnergyContracts` is the single kWh authority and "sends only the exported share to the separate power-export meter cashed by `settlePowerExport`".
- `lat.md/machinery-labor.md#Automation and energy entities` — "Export metering survives outages through `reportGridOutage`, and `settlePowerExport` refuses settlement with `GRID_DOWN` while a live meter stays intact. `sell_power_export` is canonical with `settle_power_export` as an alias."
- `lat.md/enterprise-economics.md` — "Energy and biogas settlements use the same once-key discipline ... and metered export settles once per meter credit sequence (`power-export-settlement:`)."

## Evidence matrix — identity and constants

| Claim | Symbol / file | Evidence | Class |
|---|---|---|---|
| Export tariff is 8¢/kWh | `POWER_EXPORT_CENTS_PER_KWH = 8`, `src/farmbench/engine/power-system.ts:72` | Constant is exported and used by `catalogPowerPrices` | source-verified |
| Buy tariff is 8¢/kWh | `POWER_BUY_CENTS_PER_KWH = 8`, `src/farmbench/engine/power-system.ts:75` | Exported; fallback of `catalogPowerPrices` | source-verified |
| Export share is 50% | `ENERGY_GRID_EXPORT_SHARE = 0.5`, `src/farmbench/engine/diversified-enterprises.ts:312` | Exported; used at `:441` and `:1165`; published by `get_power_status` and `energySiteStatus` | source-verified |
| Only solar/wind technologies exist | `ENERGY_TECHNOLOGIES = ['solar', 'wind']`, `diversified-enterprises.ts:95` | `isEnergyTechnology` restricts conversion; no `power export` technology, no meter asset SKU, no `buy_*` tool for a meter | source-verified |
| Meter state fields exist | `PowerState` (`exportMeterKwh`, `exportedKwh`, `exportCreditCents`, `exportCreditTotalCents`, `lastExportYearIndex`, `lastExportDay`, `exportCreditSequence`, `lastExportSequence`), `power-system.ts:27-64` | Optional, validated by `assertLeverageState` | source-verified |
| Meter has a quote authority | `powerExportQuoteCents`, `power-system.ts:700-726` | Exported; called from tools and scoring | source-verified |
| Meter has a settlement authority | `settlePowerExport`, `power-system.ts:741-838` | Exported; called by tool handler and year-end Night pass | source-verified |
| Meter can be credited | `creditPowerExportMeter`, `power-system.ts:623-661` | Called only from `settleEnergyContracts` (`diversified-enterprises.ts:1268`) and `creditStandalonePowerSurplus` (`power-system.ts:696`) | source-verified |
| `get_power_status` exposes the balance | `operations.ts:1045-1113` → `power`, `exportQuote: powerExportQuoteCents(state)`, `gridExportShare`, `settlementDueDay`, `lastExportDay`, `enablingTool: 'settle_power_export'` | Balance and quote both exposed | source-verified |
| `get_enterprise_status` exposes the balance | `diversification.ts:460-610` | Publishes `energySiteStatus` (site generation, `gridExportShare`, `settlementDueDay`) but **not** `exportMeterKwh` / quote | source-verified — **gap** (F-PE-05) |

## Complete trace

- **Exposed**: no tool creates or sells the meter. `convert_field_to_energy` only accepts `solar|wind` (schema enum from `ENERGY_TECHNOLOGIES`). The meter is created lazily by `creditPowerExportMeter` when a site settles, or when the power seam already exists.
- **Reachable**: any farm can hold a power seam; `settle_energy_contracts` requires at least one energy site; the export meter then exists.
- **Executed**: `creditPowerExportMeter` adds `Math.round(kwh)` to `exportMeterKwh` and increments `exportCreditSequence`; it refuses when the grid is down.
- **Effective**: `powerExportQuoteCents` derives the quote from `round(exportMeterKwh) × tariff`; the meter is the sole input.
- **Observable**: `get_power_status` and `buildObservation` (`infrastructure.power`, `observe-views.ts:4180-4232`) expose meter kWh, tariff, credit and grid-down; `get_enterprise_status` does not.
- **Settled/durable**: the meter is a normal `FarmState` field; `assertLeverageState` validates its bounds and `lastExportSequence ≤ exportCreditSequence`.
- **Repeatable**: state persists across ticks and year boundaries.

## Findings for this stage

- **F-PE-05 (Medium)** — `get_enterprise_status` omits `exportMeterKwh` and the export quote, so a status-only agent must already know to call `get_power_status`.
- **F-PE-10 (Low)** — no `available` predicate guards `sell_power_export`/`settle_power_export` on meter balance.

The "purchasable meter / converted field" claim is **not** made by current source or docs; checked and recorded as a non-finding.

