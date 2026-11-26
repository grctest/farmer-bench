# Stage 06 — Export meter and power — solar array

Gate classification: **Partial (metering math passes; outage/lien guards fail)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 50% export share | `diversified-enterprises.ts#ENERGY_GRID_EXPORT_SHARE:270` |
| source-verified: 8¢ buy and export tariffs | `power-system.ts#POWER_BUY_CENTS_PER_KWH:38`, `#POWER_EXPORT_CENTS_PER_KWH:35`, `#catalogPowerPrices:47-65` |
| source-verified: credit/quote/settle use the same state meter | `power-system.ts#creditPowerExportMeter:331-368`, `#powerExportQuoteCents:399-419`, `#settlePowerExport:421-503` |
| source-verified: settleEnergyContracts credits the meter from metered kWh | `diversified-enterprises.ts#settleEnergyContracts:809-855` |
| source-verified: caller price/kWh ignored | `diversification.ts#sell_power_export:176-208`, `#settle_power_export:220-242` |
| source-verified: no grid-up gate in settlement | `power-system.ts#settlePowerExport:442-466` (F-03) |
| source-verified: no lien guard in export tools | `tools/registry/diversification.ts` (absent), contrast `markets.ts#lienSaleGuard` (F-04) |
| source-verified: outage drops meter fields | `power-system.ts#reportGridOutage:146-163` (F-02) |

## Full implementation trace

Public tool/actions: `sell_power_export` and `settle_power_export` (both markets, M/A/E, orders 132.4 and 132.5); `get_power_status` (operations, `*`).
Schema/registration: two distinct names, one entry each; both use generated closed fallback schemas and declare no required arguments. Dispatcher's code-objection path (e.g. `NOTHING_TO_SETTLE`) is registered.
Availability: no meter predicate; both are offered in M/A/E with an empty meter. The handler returns `NO_POWER_EXPORT`/`NOTHING_TO_SETTLE` with `enablingTool: 'settle_energy_contracts'`; the opportunity catalog points to that tool even when a balance exists (F-08).
Handler → engine mutation: both handlers read `powerExportQuoteCents(state)`, record `ignoredArgs` for price/tariff/kWh keys, and call `settlePowerExport(state, clock)` with no caller economics.
Engine mutation: settlement posts cash debit/other_income credit for `round(exportMeterKwh × 8)`, zeroes `exportMeterKwh`, accumulates `exportedKwh`, `exportCreditCents`, `exportCreditTotalCents` and stamps `lastExportYearIndex`/`lastExportDay`. No explicit year guard; repeat settlement returns `NO_POWER_EXPORT` because the meter is zero.
Scheduler/Night: `advancePowerNight` runs through `runNightAutomations` (`automation.ts:564`), decrements outage days and burns generator fuel but does not change the export meter; storm outages via `events.ts#createEventSystem` call `reportGridOutage`, which drops meter fields (F-02).
Observation/alert: `get_power_status` returns raw `power`; `buildObservation` publishes `energyExport` with `enablingTool: 'settle_power_export'`; alerts in `observe-alerts.ts` report the outage with `get_power_status`/`refuel_generator`, not an export-blocked code.
Ledger/NAV/settlement: one cash posting per settlement; no receivable is created; NAV changes through cash only. `environmentalQualityBreakdown` power bucket reads `availabilityFactor` with neutral default and no producer (verified neutral).
Invariants: `assertLeverageState` validates outage/generator fields but not meter fields (F-10).
Evidence class: source-verified; no runtime probe.

## Conclusion

The 50%/8¢ math and caller-proof quoting are implemented. A grid-down site can still mint export cash (F-03), a storm outage erases the accumulated meter (F-02), and liens are ignored (F-04), so the loop is not fully settled or durable.
