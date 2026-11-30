# Stage 06 — Outage and grid interaction — Power export meter

Gate classification: **Fully functional**.

## Claim under audit

Verify `reportGridOutage`, `powerAvailable`, `advancePowerNight`, `stormOutageDays` gate export; grid-down mints no cash and is observable.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | grid/weather outage tools; `sell_power_export` |
| Registration + availability predicate | outage precondition in `settlePowerExport` |
| Handler | `reportGridOutage` (:167), `stormOutageDays` (:293) set outage days; `powerAvailable` (:155) checks state |
| Engine mutation | `settlePowerExport` returns `GRID_DOWN` and leaves the meter intact (:490-500); `advancePowerNight` (:232) ticks outage |
| Scheduler / Night caller | Night power pass advances outages |
| Persisted state + invariants | `outageDaysRemaining`, `gridUp` persisted |
| Observation / alert | `get_power_status` `available`, `power`, enabling tool; `GRID_DOWN` reason |
| Ledger / NAV settlement | no posting during outage |
| Exact source symbols | `power-system.ts#powerAvailable:155`, `#reportGridOutage:167`, `#advancePowerNight:232`, `#stormOutageDays:293`, settlement :490-500 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | outage helpers live | `power-system.ts:155,167,232,293` | source-verified | PASS |
| 2 | settlement gated by grid | :490-500 | source-verified | PASS |
| 3 | no cash mint grid-down | rejection before ledger :532 | source-verified | PASS |
| 4 | outage observable | `operations.ts:1032-1039` | source-verified | PASS |

## Gate assessment

All seven gates PASS in source.

## Findings pinned to this stage

None.

## Stage verdict

Outages gate export without minting cash. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. F-PE-03 is a Low provider-surface alias note only. Post-remediation context: F-PE-02 — `get_power_status` publishes `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay` and `enablingTool`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/power-system.ts#powerExportQuoteCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
