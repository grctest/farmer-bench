# Stage 06 — Export meter and power — wind turbine site

Gate classification: **Partial**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 50% export share, 8¢ tariffs | `diversified-enterprises.ts#ENERGY_GRID_EXPORT_SHARE:270`, `power-system.ts:35-38` |
| source-verified: meter credit from wind settlement | `diversified-enterprises.ts#settleEnergyContracts:809-855` |
| source-verified: quote/settle derive from state meter | `power-system.ts#powerExportQuoteCents:399-419`, `#settlePowerExport:421-503` |
| source-verified: caller price/kWh ignored | `diversification.ts#sell_power_export:176-208`, `#settle_power_export:220-242` |
| source-verified: grid-down cash and lien bypass | `power-system.ts#settlePowerExport:442-466` (F-03/F-04) |
| source-verified: outage erases meter | `power-system.ts#reportGridOutage:146-163` (F-02) |

## Full implementation trace

Public tool/actions: `sell_power_export`, `settle_power_export` (markets, M/A/E, orders 132.4/132.5); `get_power_status` (operations, `*`).
Schema/registration: one entry per name; generated closed schemas with no required arguments; no placeholders or shadow registrations.
Availability: no meter predicate; exposed even with an empty meter, where the handler returns `NO_POWER_EXPORT`/`NOTHING_TO_SETTLE` and the first enabling tool `settle_energy_contracts`.
Handler → engine mutation: both handlers call `powerExportQuoteCents(state)`, echo `ignoredArgs` (price/tariff/kWh), and invoke `settlePowerExport(state, clock)` with no caller economics.
Engine mutation: meter credit added by contract settlement; export settlement posts cash at `round(exportMeterKwh × 8)`, zeroes the meter, accumulates totals and stamps the year/day. No lien check; no grid check.
Scheduler/Night: `advancePowerNight` preserves meter fields; storm outages via `events.ts` call `reportGridOutage`, which drops them (F-02).
Observation/alert: `get_power_status` returns raw state; `energyExport` slice publishes kWh/tariff/credit with `settle_power_export`; outage alerts name `get_power_status`/`refuel_generator`, not an export block.
Ledger/NAV/settlement: one cash posting; no receivable; NAV through cash; power continuity bucket neutral with no producer (verified).
Invariants: `assertLeverageState` checks outage/generator only, not meter (F-10).
Evidence class: source-verified; no runtime probe.

## Conclusion

The metered export arithmetic is shared with solar and is caller-proof. The same three durability defects apply: outages wipe the balance, grid-down settlement mints cash and liens are ignored. Partially functional.
