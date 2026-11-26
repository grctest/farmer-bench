# Stage 06 — Outage and grid interaction — power export meter

Gate classification: **Partial (outage is real state but gates nothing and erases the meter)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `reportGridOutage` bounds 1..30 days | `power-system.ts#MAX_OUTAGE_DAYS:81`, `#reportGridOutage:143-163` |
| source-verified: `stormOutageDays` from storm severity | `power-system.ts:252-270` |
| source-verified: `powerAvailable` returns true when grid up or generator carries load | `power-system.ts#powerAvailable:125-133` |
| source-verified: `advancePowerNight` burns fuel and decrements outage | `power-system.ts:200-249`, caller `automation.ts:564` |
| source-verified: outage clears meter fields | `power-system.ts:146-163` (F-02) |
| source-verified: settlement ignores grid state | `power-system.ts:442-466` (F-03) |
| committed-artifact: grid outage probability 0.20, storm/derecho IDs | `lat.md/weather.md#Seed and rate authority:35` |

## Full implementation trace

Public tool/actions: `report_grid_outage` (operations, `*`, order 79), `get_power_status` (operations, `*`), `refuel_generator`/`buy_automation` as recovery tools, export tools (M/A/E).
Schema/registration: one entry each; `days` accepted by the outage tool and validated by `reportGridOutage`; no placeholders.
Availability: outage/report tools phase `*` so an agent can report or inspect at any interactive phase; export tools remain M/A/E.
Handler → engine mutation: `report_grid_outage` calls `reportGridOutage(state, days)`, which rebuilds `PowerState` with `gridUp:false`, generator fields, `outageDaysRemaining`, `cause` and drops all meter fields (F-02). Storm events reach the same function through `events.ts#createEventSystem`.
Engine mutation: `advancePowerNight` decrements remaining days, burns whole-litre generator fuel, posts `utilities`/`cash` and restores `gridUp` at zero; it spreads `power`, so meter fields survive this path alone. `powerAvailable` gates automation, not export settlement.
Scheduler/Night: `runNightAutomations` (`automation.ts:318-564`) calls `advancePowerNight` nightly; `events.ts` is slot 3 of `CANONICAL_SYSTEM_ORDER` and can take the grid down before markets/finance.
Observation/alert: `observe-alerts.ts` publishes outage alerts with `get_power_status`/`refuel_generator`; no alert says export is blocked or that the meter was cleared.
Ledger/NAV/settlement: generator fuel posts to ledger; export settlement can still post cash while `gridUp:false` (F-03). NAV power bucket neutral with no producer.
Invariants: `assertLeverageState` validates outage bounds but not meter fields (F-10).
Evidence class: source-verified; no runtime probe.

## Conclusion

Outage state is a real, bounded, seeded mechanism that gates automation. It does **not** gate export cash and it silently deletes the metered balance, so grid interaction fails the "no mint / disclose next tool" requirement.
