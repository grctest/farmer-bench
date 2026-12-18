# Stage 8 — Observation and alerts (`solar`)

**Verdict: Fully functional for disclosure** (source-verified). The status reads disclose condition, capacity, floor, export share, settlement due day, `solarMjToday` and the next enabling tool. Proactive alerts are absent for settlement/export and are tracked in stages 5–6.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| Condition, capacity, PR, conditionFactor | `diversification.ts#get_enterprise_status.energySiteStatus` | source-verified | Observable |
| Contracted floor + export share + due day + enabling tool | same (fields `contractedFloorShare`, `gridExportShare`, `settlementDueDay`, `enablingTool: 'settle_energy_contracts'`) | source-verified | Observable |
| `solarMjToday` from regime weather | `diversification.ts#energyWeather.solarMjToday`; `observe-views.ts#solarMjToday` | source-verified | Observable |
| Export quote + enabling tool | `operations.ts#get_power_status` (`exportQuote`, `gridExportShare`, `settlementDueDay`, `enablingTool: 'sell_power_export'`) | source-verified | Observable |
| Alerts / deadlines exist for energy | `observe-alerts.ts#enterpriseAlerts`, `#namedDeadlines` — **no energy case** | source-verified | Gap (see stages 5/6) |

## Complete trace

- **Public tool/action and schema.** `get_enterprise_status` (order 136, phase `'*'`) and `get_power_status` (order 80, phase `'*'`), both read-only; the field observation (`buildObservation`/`observe-views.ts`) is the always-on provider view.
- **Registration / availability predicate.** Both status tools are provider-visible with no availability predicate, so an agent can ground itself in every phase and before any conversion.
- **Handler.** `get_enterprise_status` builds `energyWeather` via `regimeWeatherForDay(state, clock.day)` and `energySiteStatus` by joining each `EnergySite` to its `state.structures` entry; `get_power_status` calls `powerExportQuoteCents` and `standalonePowerSurplusKwh` for the optional advisory `generatedKwh`.
- **Engine mutation.** None; observations are projections of persisted state.
- **Scheduler/Night caller.** `buildObservation` is rebuilt per dispatcher round; Night notices feed `observation.notices` but no energy notice is produced by the current Night path.
- **Persisted state and invariants.** All disclosed fields come from persisted `energySites`, `structures`, `extendedSystems.power` and `runConfig`; enabling-tool hints are checked by `enabling-tool-integrity.ts#validateRegisteredToolReference` once the registry installs its names, so no phantom tool is advertised.
- **Observation/alert.** Disclosure is complete; the missing proactive alerts are SO-SETTLE-TIMING and SO-EXPORT-PROMPT (stages 5/6), not a disclosure defect. Opportunity discovery also lists `energy`/`sell_power_export` levers with their prerequisite tools through `profit-opportunities.ts#PROFIT_OPPORTUNITIES` and `visibleProfitOpportunities`, with a dynamic `tool` override when `exportMeterKwh > 0` (`visibleProfitOpportunities` lines 1050–1056).
- **Ledger/NAV settlement.** No cash moves in observation; `settlementDueDay` is a presentation of `ENERGY_SETTLEMENT_DAYS = 365`.
- **Exact source symbols.** `src/farmbench/tools/registry/diversification.ts#get_enterprise_status` (orders 136, 136.5), `#regimeWeatherForDay`; `src/farmbench/tools/registry/operations.ts#get_power_status`; `src/farmbench/engine/observe-views.ts#solarMjToday`, `#projectFieldBlocks`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts`, `#namedDeadlines`, `#domainObservationAlerts`; `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`, `#visibleProfitOpportunities`; `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`.

## Findings

None at this stage for disclosure; the alert gaps are recorded as SO-SETTLE-TIMING and SO-EXPORT-PROMPT in `findings-and-fixes.md`.

[Back to index](README.md).
