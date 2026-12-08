# Stage 5-7: Settlement, tools and liability

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Settlement | `settle_energy_contracts` | order 132 | sums weather, calls engine | marks `lastSettledYearIndex`, stores metered fields | none | `energySites[].lastSettled*` | `OK` data with solar total, wind multiplier, kWh, export kWh, floor share | posts `cash`/`other_income`; credits export meter | `engine/diversified-enterprises.ts:766-924` | source-verified |
| Export | `sell_power_export` (canonical) / `settle_power_export` (alias) | orders 132.4 / 132.5 | `settlePowerExportTool` | zeroes meter, accumulates exported kWh | `advancePowerNight` only for outage | `extendedSystems.power.export*` | quote in tool data and `get_power_status` | posts `cash`/`other_income` | `engine/power-system.ts:575-719`; `registry/diversification.ts:100-145, 299-322` | source-verified |
| Tools / price | both export tools | phase `M/A/E` | ignore `priceCents`, `tariffCentsPerKwh`, `exportKwh` | engine tariff only | none | n/a | `ignoredArgs` echoed | engine quote | `registry/diversification.ts:107-118` | source-verified |
| Liability | `retire_enterprise` target `energy` | order 137 | pays decommission on divestiture | removes sites, structures, `energyUse` | none | clears `energySites` | data: released liability, cash paid, unpaid | debits `accounts_payable`, credits `cash` | `registry/diversification.ts:699-771` | source-verified |

## Trace

- Settlement is real: revenue is `max(floor, contractedKwh * buyPrice)` per site, posted to cash and other income, and the exported 50% is credited to the power-export meter rather than paid twice (`engine/diversified-enterprises.ts:820-857, 907-909`; `ENERGY_GRID_EXPORT_SHARE` `:284`). A second settlement in the same year returns `ALREADY_SETTLED` (`:774-785`).
- The engine-derived quote is authoritative: both export tools derive kWh, tariff and credit from state and echo any caller `priceCents`/`tariffCentsPerKwh`/`exportKwh` in `ignoredArgs` instead of using them (`registry/diversification.ts:106-118`). `settlePowerExport` likewise accepts no caller price or kWh (`engine/power-system.ts:598`).
- The lien gate applies to both export tools and checks `power_export` plus every energy-site id (`registry/diversification.ts:83-96`).
- **Liability gap:** decommission is booked at conversion but never debited at end of life. The only cash settlement is explicit divestiture, capped by the `accounts_payable` balance and available cash (`registry/diversification.ts:710-740, 764-770`). Over a 365-day horizon with no end-of-life trigger, an agent that keeps the asset forever carries the payable and never pays it; an agent that divests may pay only part if cash is short (`unpaidDecommissionCents`). There is no forced-liquidation/Night path that settles it.
- No Night/scheduler caller settles energy contracts; the once-per-year guard advances only when the agent calls the tool. Missing the call loses that year's revenue; a profit-opportunity entry advertises `settle_energy_contracts` once a site exists, but there is no deadline (`profit-opportunities.ts:350-355, 636-641`; `grep` shows the only settlement caller is `registry/diversification.ts:281`).
