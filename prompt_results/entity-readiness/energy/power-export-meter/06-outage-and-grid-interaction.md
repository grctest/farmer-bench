# Stage 6 — Outage and grid interaction

**Verdict: Fully functional.**

A grid-down meter cannot mint export cash. `reportGridOutage` / `reportStormGridOutage` / `stormOutageDays` gate export through `settlePowerExport`'s `GRID_DOWN` refusal while leaving the meter intact; `advancePowerNight` carries the outage and fuel across Night ticks; and `get_power_status` discloses the outage and its own next tool. A usable generator restores farm load (`powerAvailable`) but never an islanded export connection.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Status |
|---|---|---|---|
| Grid-down refusal | `settlePowerExport` L659–669: `ok:false, code:'GRID_DOWN', data:{enablingTool:'get_power_status', exportMeterKwh}` | source-verified | Confirmed |
| Outage entry point | `reportGridOutage` (power-system.ts L246–325) sets `gridUp:false`, bounded days, cause, `ALREADY_OUT` guard | source-verified | Confirmed |
| Storm-derived outages | `stormOutageDays` (L446–455) and `reportStormGridOutage` (L463–473); caller in `engine/events.ts` L1148–1151, L1255 | source-verified | Confirmed |
| Night advance + fuel burn | `advancePowerNight` (L361–434) called by `engine/automation.ts#runAutomationNight` L859; burns generator fuel, posts fuel cost, emits `OUTAGE_FUEL_EXHAUSTED` notice | source-verified | Confirmed |
| Power availability gate | `powerAvailable` (L233–242) returns false on grid-down unless a usable generator covers installed load | source-verified | Confirmed |
| Grid-down in tool surface | `report_grid_outage` → `reportGridOutage` (operations.ts L945); mapped to `PRECONDITION_FAILED` at L962–969 | source-verified | Confirmed |
| Meter preserved across outage | `reportGridOutage` spreads `...prior` and only sets grid flags/fuel; `creditPowerExportMeter` preserves grid fields (L535–541) | source-verified | Confirmed |
| Agent sees outage | `get_power_status` publishes `power` (with `gridUp`, `outageDaysRemaining`, `cause`), `available`, `lowReserveAlert`, `outageHazard` (operations.ts L1006–1039) | source-verified | Confirmed |

## End-to-end trace

- **Public tool / action / schema.** `report_grid_outage` (`operations` domain) exposes outage reporting; `get_power_status` exposes observation; `sell_power_export` / `settle_power_export` are the sale tools. All have generated or declared closed schemas.
- **Registration / availability predicate.** `report_grid_outage` and `get_power_status` are registered operations tools; `reportStormGridOutage` is engine-only, called by the event system (`events.ts` L1148–1151) on storm/derecho/hail/blizzard/winter_storm events, not directly by an agent tool.
- **Handler.** `settlePowerExportTool` calls `settlePowerExport`, which checks `!power.gridUp` **before** the once-key and posting (power-system.ts L659). The registry remaps `GRID_DOWN` to `PRECONDITION_FAILED` with the original data retained (diversification.ts L132–137).
- **Engine mutation.** `reportGridOutage` sets `gridUp:false` and bounded `outageDaysRemaining`; `advancePowerNight` decrements nights, burns fuel, posts a `utilities`/`cash` ledger pair for fuel, clears `cause` when the grid returns, and emits an exhaustion notice enabling `refuel_generator`. None of these touch `exportMeterKwh`.
- **Scheduler / Night caller.** `runTick` runs the registered systems including automation Night (`tick.ts#runTick` L83–120; `automation.ts` L859), then validates invariants. Storm outages are applied in `events.ts` when events resolve.
- **Persisted state / invariants.** `outageDaysRemaining` bounded by `MAX_OUTAGE_DAYS` and validated as a safe integer (`invariants-extra.ts` L370–376); cause is a known storm id or classified label (`power-system.ts` L287–302).
- **Observation / alert.** `lowGeneratorReserveAlert` (L805–828) names `refuel_generator`; `powerLoadSheddingPolicy` (L770–785) publishes `mode:'skip_all'`, `powerAvailable`, and enabling tools `get_power_status`/`refuel_generator`. `get_power_status` advertises `settle_power_export` statically, while the grid-down refusal itself names `get_power_status`.
- **Ledger / NAV settlement.** Fuel cost posts to `utilities`/`cash` only (power-system.ts L376–391). No export cash posts during an outage; the opt-in power-availability NAV bucket may take a haircut via `derivePowerAvailabilityFactor` (stage 9) but never credits export.
- **Evidence class:** source-verified.

## Reality walk

- **Storm during a credited meter:** `reportStormGridOutage` sets grid down; `sell_power_export` returns `PRECONDITION_FAILED` (wrapping `GRID_DOWN`) with the meter balance intact and `enablingTool:'get_power_status'`. No cash minted.
- **Grid restored after `outageDaysRemaining` nights:** `advancePowerNight` sets `gridUp:true`; the same meter can then settle once (stage 4 once-key still applies).
- **Generator present:** `powerAvailable` may be true for farm load, but `settlePowerExport` still refuses while `gridUp` is false — export requires a live grid, matching the design note in `lat.md/enterprise-economics.md#Energy lifecycle`.

Back to the [pack index](README.md).
