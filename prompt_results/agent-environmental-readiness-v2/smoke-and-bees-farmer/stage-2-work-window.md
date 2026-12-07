# Stage 2 - Work-window assessment

**Agent goal:** smoke actually flags a day as restricted.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `manage_work_windows`; internal `workWindowGateForOrder` |
| Registration / availability | `src/farmbench/tools/registry/work-windows.ts:workWindowToolEntries` |
| Handler | `workWindowForDay` (`src/farmbench/engine/work-windows.ts:94`), `assessWorkWindow` (`:189`) |
| Engine mutation | caches the upcoming day at Night (`advanceWorkWindowNight`, `:148`) |
| Scheduler / Night caller | Night work-window pass |
| Persisted state / invariants | `workWindow.today` |
| Observation / alert | statuses `open`/`marginal`/`closed`, codes `SMOKE_RESTRICTED`, `LIGHTNING_WINDOW`, `TRAFFICABILITY`, `OK` |
| Ledger / NAV | none |
| Source symbol | `src/farmbench/engine/work-windows.ts:14` (`SMOKE_RESTRICT_INDEX` 55) |
| Evidence class | source-verified |

## Trace

`workWindowForDay` draws a 0-100 smoke index on the isolated `weather.ops` stream
(`src/farmbench/engine/work-windows.ts:105`). `assessWorkWindow` marks smoke `closed` at >= 55,
`marginal` at >= 35 and open below (`:214`). The `wildfire_smoke` event can raise the cached index
to `WILDFIRE_SMOKE_INDEX` (80) (`src/farmbench/engine/events.ts:995`).

Consumers: field-work tools refuse a closed spray/harvest window
(`src/farmbench/tools/registry/field-work.ts:184`), the scheduler gates work orders
(`src/farmbench/engine/scheduler/index.ts:612`) and labor-system gates night work
(`src/farmbench/engine/labor-system.ts:544`). Apiary direct actions are not among them (F40-1).

## Stage gates

- Exposed: yes.
- Reachable: yes when the seam is enabled.
- Executed: yes.
- Effective: yes for field work orders.
- Observable/recoverable: codes and enabling tool.
- Settled/durable: cached seam.
- Repeatable/economical: daily.

**Verdict: fully functional** for field work; apiary labor is out of the gate (F40-1).
