# 06 — Outage and grid interaction

**Stage verdict: partially functional** — an outage blocks export cash and is visible to the agent, but the export kWh generated during an outage are lost rather than retained.

## Evidence matrix — outage gate

| Gate | Symbol / file | Evidence | Class |
|---|---|---|---|
| Outage is reported | `reportGridOutage`, `power-system.ts:281-380` (bounded 1..30 days, `ALREADY_OUT` on a duplicate without `extend`); `report_grid_outage` tool, `operations.ts:997-1040` | Sets `gridUp:false`, `outageDaysRemaining`, `cause` | source-verified |
| Storm severity maps to outage length | `stormOutageDays`, `power-system.ts:536-550`; `reportStormGridOutage`, `:553-562`; event system callers, `events.ts:1146-1155` | Storm/derecho/hail/blizzard/winter_storm only; 1..4 nights bounded | source-verified |
| Nightly countdown and fuel | `advancePowerNight`, `power-system.ts:427-525`, called from `runNightAutomations` (`automation.ts:897`) on every night tick via the scheduler (`scheduler/index.ts:2325-2332`) | Decrements remaining, restores `gridUp` at 0, charges generator fuel, emits `OUTAGE_FUEL_EXHAUSTED` with `refuel_generator` | source-verified |
| Power availability gate | `powerAvailable`, `power-system.ts:268-279` | Used by automation (`automation.ts`), observation and `powerLoadSheddingPolicy`; an outage without a usable generator means no automation | source-verified |
| Settlement refuses while down | `settlePowerExport:762-779` — `GRID_DOWN` with `enablingTool: 'get_power_status'`, `reason: 'grid_down'`, `exportMeterKwh` | No cash, no meter reset; the meter stays intact | source-verified |
| Quote zeroed while down | `powerExportQuoteCents:727-728` — `creditCents = gridDown ? 0 : round(kwh × tariff)`, `gridDown: true` | The quote itself discloses the outage | source-verified |
| Crediting refuses while down | `creditPowerExportMeter:627-629` returns `state` unchanged | The export share from a grid-down site settlement is **dropped** — **F-PE-04** | source-verified |
| Agent sees the outage | `get_power_status` returns `power`, `exportQuote.gridDown`, `outageHazard`; `buildObservation` → `infrastructure.power` (`observe-views.ts:4164-4232`) includes `gridUp`, `cause`, `outageDaysRemaining`, `exportGridDown`; alerts in `observe-alerts.ts:2010-2014` and `:3660-3663` name `get_power_status` | Enabling tool `get_power_status` / `refuel_generator` | source-verified |
| No export cash minted during outage | `settlePowerExport` returns before `postLedgerEntry` | Verified by control flow | source-verified |

## Complete trace

- **Tool**: `report_grid_outage` (`operations.ts:997`, phase `*`), and the events system (`events.ts:1146-1155`, `:1240-1265`) for storms and the seeded annual outage.
- **Handler**: normalizes cause against a closed set (`storm|derecho|hail|blizzard|winter_storm|power_outage|unspecified|unclassified`), applies `extend` semantics.
- **Engine mutation**: `gridUp:false`, `outageDaysRemaining` bounded to `MAX_OUTAGE_DAYS = 30`.
- **Scheduler/Night**: `advancePowerNight` burns generator fuel and restores the grid; `settleEnergyAtYearEndNight` may then settle exports (if grid is back up).
- **Persisted state**: `extendedSystems.power.{gridUp, outageDaysRemaining, cause, outageNights, outageFuelUsedL, outageFuelCostCents, lastOutage}`.
- **Observation/alert**: outage alert, fuel-exhausted notice, `exportGridDown` and `exportQuote.gridDown`.
- **Settled**: `settlePowerExport` is the only export payer and it refuses when down.

## Findings

- **F-PE-04 (Medium)**: the grid-down branch of `creditPowerExportMeter` makes the `settleEnergyContracts` call drop the export share. The `settleEnergyContracts` response still reports `exportKwh` in `data` and stamps `lastSettledYearIndex`, so the loss is invisible and unrecoverable.
- **F-PE-03 (Medium)**: `powerExportQuoteCents(state).creditCents` is 0 when `gridDown`, and `computeNav` uses it as the receivable — so an intact meter vanishes from NAV for the duration of the outage, contradicting the comments in `scoring.ts:906-909` and `systems.ts:185-186`.
- **F-PE-08 (Low)**: the public tool maps `GRID_DOWN` → `PRECONDITION_FAILED`; `lat.md/machinery-labor.md` says `GRID_DOWN`.

