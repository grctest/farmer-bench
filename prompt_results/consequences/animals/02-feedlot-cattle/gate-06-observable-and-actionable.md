# Gate 6 — Observable and actionable

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Pen/care reasons | bedding/pen-cleaning due | `careStatus` (`care.ts:402`), `penCleaningDueDays` (`:348`) |
| Reserve alerts | feed cover, frozen water, falling condition | `reserveAlerts` (`livestock-reserves.ts:765`) | source-verified |
| Ration status | evaluate ration vs phase | `evaluateRation` (`livestock-ration.ts:210`) surfaced via `herdRationStatus` (`foundation.ts:383`) | source-verified |
| Health programme | overdue tasks | `herdHealthAlerts` (`herd-health-programme.ts:469`) | source-verified |
| Water outage notice | STOCK_WATER_FROZEN/FAILED | `livestock-tick.ts:417-447` | source-verified |
| Disposal preview | would-be charge disclosed | `disposalCompoundingPreview` (`livestock-husbandry.ts:1602`), `foundation.ts:382` | source-verified |
| Aggregator | `buildObservation` | `observe.ts:2931` | source-verified |

## Verdict

Functional for reserve/care/health/ration/water/disposal-preview disclosure; each alert
names an enabling tool.
