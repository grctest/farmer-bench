# Stage 3 - Quote and price authority

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Does `powerExportQuoteCents` price the metered share at the 8c/kWh buy tariff from state, with integer kWh and cents, ignoring any caller price, and does the quote vary with the meter rather than being fixed?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Quote | `powerExportQuoteCents(state, prices?)` reads `round(power.exportMeterKwh ?? 0)`, floors at 0, and returns `tariffCentsPerKwh`, `buyCentsPerKwh` and `creditCents = round(kwh x exportTariff)` (`src/farmbench/engine/power-system.ts:596-616`). |
| Price authority | `catalogPowerPrices(prices?)` (`:68-86`): catalog values used only when finite and >= 0, else `POWER_EXPORT_CENTS_PER_KWH = 8` / `POWER_BUY_CENTS_PER_KWH = 8`. |
| Caller price | The export tool echoes `priceCents`, `tariffCentsPerKwh`, `exportKwh` in `ignoredArgs` and never forwards them (`src/farmbench/tools/registry/diversification.ts:104-108`, `:125`). |
| Integer quantities | kWh rounded in the quote and in `creditPowerExportMeter` (`power-system.ts:530`); cents rounded (`:614`). |
| Below/above variation | The credit is linear in the meter, so a below-floor season (e.g. multiplier 0.4 on a wind site) mints fewer kWh than an above-floor season (multiplier 1.6); the quote is derived, not fixed. The *price* itself is constant at 8c because no catalog is threaded (EN-PE-06), so a price counterfactual needs an engine-level caller. |
| Observation | `get_power_status.exportQuote` (`operations.ts:919`); sales slice `energyExport` (`observe-views.ts:1346-1357`). |
| Exact symbols | `powerExportQuoteCents`, `catalogPowerPrices`, `POWER_EXPORT_CENTS_PER_KWH`. |

## Trace

1. The meter is the only input; the tariff resolves from the (absent) catalog to the published defaults.
2. The credit is `kWh x tariff`, rounded once.
3. A caller cannot move either factor.

## What holds

- State-derived, integer, caller-proof.
- Quote varies with metered kWh.

## Gaps

- The catalog parameter has no production caller, so the tariff is effectively pinned at 8c (EN-PE-06). This is a doc/authority drift, not a wrong price.
