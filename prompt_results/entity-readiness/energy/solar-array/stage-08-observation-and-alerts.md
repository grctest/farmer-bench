# Stage 8 — Observation and alerts

## Stage question

Do `get_enterprise_status`, `get_power_status`, `buildObservation` and `solarMjToday` disclose condition, capacity, contracted floor, export share, settlement due day and the next enabling tool?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | All read tools registered once, phase `*`. |
| Reachable | Pass | source-verified | No prerequisites. |
| Executed | Pass | source-verified | Pure reads. |
| Effective | Partial | source-verified | Most fields are state-derived; the `energyExport` slice is gated on a constant. |
| Observable | Partial | source-verified | Pending export balance has no alert; only power-outage alerts exist. |
| Settled & durable | N/A | — | Read-only. |
| Repeatable | Pass | source-verified | Deterministic projection. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Site condition/capacity/PR/floor/share/due day | `diversification.ts#get_enterprise_status` lines 477-505 | source-verified | All present and derived from the site + structure. |
| Weather today | lines 464-476 | source-verified | `solarMjToday`, `windMs`, `settlementDays`. |
| Digester status fields | lines 506-544 | source-verified | Includes annual revenue from the installed record (resolved item). |
| Export quote/share/due day/last export day | `operations.ts#get_power_status` lines 858-889 | source-verified | `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay`, `enablingTool`. |
| `solarMjToday` on field observation | `observe-views.ts` line 2243 | source-verified | Confirmed. |
| `energyExport` slice condition | `observe-views.ts` line 1268 `exportQuote.exportableKwh > 0 || digesterNavDeltaCents() > 0` | source-verified | **Gap:** `digesterNavDeltaCents()` is the constant 200,000 (lines 927-933), so the slice always appears. |
| Energy settlement alert/deadline | searched `observe-alerts.ts` | source-verified | **Gap:** only power-outage/generator alerts; no "energy contract unsettled" alert. |

## Trace

`get_enterprise_status` → `state.extendedSystems.diversified` + `state.structures` lookup → `energySiteStatus[]` and `digesterStatus` → `regimeWeatherForDay(state, clock.day)` for `energyWeather` → `get_power_status` → `power` record + `powerExportQuoteCents(state)` → `buildObservation` → `observe-views` slices, including `energyExport` at line 1267 → `buildObservationTail` → agent.

## Source-verified specifics and gaps

- The prompt's required disclosures are present except that a pending meter balance is not surfaced as an alert or deadline (only inside the observation slice and status tools).
- The `energyExport` slice's gate is a tautology because `digesterNavDeltaCents()` is a constant positive number, so an agent with neither a digester nor a meter is shown an `energyExport` slice pointing at `settle_power_export` (part of EN-SOL-06).
- `get_enterprise_status` for a digester-only farm sets `enablingTool: settle_biogas_revenue` correctly, but the profit-opportunity "sell_power_export" advertises `settle_energy_contracts` whenever the meter is empty, even when only a digester exists (`profit-opportunities.ts` lines 636-641, 941-945) (part of EN-SOL-06, Low).
