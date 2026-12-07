# Stage 3 — Quote and price authority

## Stage question

Does `powerExportQuoteCents` price the metered share at the 8¢/kWh buy tariff from state, with integer kWh and cents, and do the export tools ignore caller price and kWh?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Quote is returned by `get_power_status` and used by the settlement handler. |
| Reachable | Pass | source-verified | Pure read of state. |
| Executed | Pass | source-verified | Both settlement names call the same quote. |
| Effective | Pass | source-verified | Credit = `round(kWh × tariff)`. |
| Observable | Pass | source-verified | `tariffCentsPerKwh`, `creditCents`, `exportableKwh`. |
| Settled & durable | Pass | source-verified | Quote is recomputed; settlement stamps the result. |
| Repeatable | Pass | source-verified | Deterministic. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Quote reads state meter | `#powerExportQuoteCents` 584-587 | source-verified | `Math.max(0, Math.round(power.exportMeterKwh ?? 0))`. |
| Tariff from catalog/published | `#catalogPowerPrices` 64-82 | source-verified | 8¢ default. |
| Integer cents | line 593 | source-verified | `Math.round(exportableKwh × tariff)`. |
| Caller price ignored | `settlePowerExportTool` 107-109, 126 | source-verified | `priceCents`, `tariffCentsPerKwh`, `exportKwh` echoed in `ignoredArgs`. |
| Quote is derived, not fixed | arithmetic from 584-593 | source-verified | 0 kWh → 0¢; 1,000 kWh → 8,000¢; 2,500 kWh → 20,000¢. |
| Both names share the quote | 308, 320 | source-verified | Same `settlePowerExportTool`. |

## Trace

`get_power_status` / `sell_power_export` / `settle_power_export` → `powerExportQuoteCents(state)` → `extendedSystems.power.exportMeterKwh` → `catalogPowerPrices(prices)` → published 8¢ → `creditCents`.

## Source-verified specifics and gaps

- The quote is a pure function of state and the engine tariff; no caller price path exists (source-verified).
- Because no probe was authorised, the below/above-floor counterfactual is shown as arithmetic, not execution.
- No gap in this stage.
