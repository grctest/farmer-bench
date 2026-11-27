# Stage 03 — Quote and price authority — power export meter

Gate classification: **Pass**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: quote reads state meter only | `power-system.ts#powerExportQuoteCents:399-419` |
| source-verified: 8¢ export tariff via `catalogPowerPrices` | `power-system.ts:35,47-65` |
| source-verified: integer kWh/cents | `power-system.ts:408-417` |
| source-verified: caller price/kWh ignored and echoed | `diversification.ts#sell_power_export:176-208`, `#settle_power_export:220-242` |
| source-verified: below/above-floor seasons change the quote through metered kWh | `diversified-enterprises.ts:781-789`, `power-system.ts:788` |

## Full implementation trace

Public tool/actions: `sell_power_export`, `settle_power_export` (markets, M/A/E); `get_power_status` (read).
Schema/registration: one entry per name; generated closed schemas list no price/kWh property; no placeholders.
Availability: M/A/E by phase only; an empty meter returns `NO_POWER_EXPORT` with `enablingTool: 'settle_energy_contracts'`, so the prerequisite is disclosed on rejection.
Handler → engine mutation: handlers call `powerExportQuoteCents(state)` without `prices`, record `ignoredArgs` for `priceCents`, `tariffCentsPerKwh`, `exportKwh`, then call `settlePowerExport` with no caller economics.
Engine mutation: quote uses `max(0, round(exportMeterKwh))`, `catalogPowerPrices(undefined)` → 8¢/8¢, and `creditCents = round(exportableKwh × 8)`. A below-floor solar/wind season produces fewer metered kWh and therefore a smaller quote; an above-floor season produces a larger one. The floor applies only to contract revenue, not to the quote.
Scheduler/Night: no Night caller for quoting; quote is recomputed against current state each call.
Observation/alert: `buildObservation#energyExport` publishes the same quote fields as the tool, with `enablingTool: 'settle_power_export'`.
Ledger/NAV/settlement: quoting posts nothing; settlement uses a freshly recomputed quote rather than the response data.
Invariants: none on quote; meter fields unchecked (F-10).
Evidence class: source-verified; counterfactual is source-derived arithmetic, not runtime-probed.

## Conclusion

Price and quantity authority is state-derived, integer and caller-proof at both tool surfaces. Pass.
