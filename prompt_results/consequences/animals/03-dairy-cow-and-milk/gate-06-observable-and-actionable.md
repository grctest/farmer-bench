# Gate 6 — Observable and actionable

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Tank readout | temp, grade, dump share | `bulkTankObservation` (`dairy-operations.ts:372`) | source-verified |
| Dump notice | DUMP / warm-tank flag with message | `tankDumpNotice` (`dairy-operations.ts:557`) consumed `livestock-tick.ts:613-631` | source-verified |
| Milk hold status | active, until tick, remaining | `milkHoldStatus` (`livestock-reportable.ts:176`) | source-verified |
| Health programme | SCC/lameness/etc overdue | `herdHealthAlerts` (`herd-health-programme.ts:469`) | source-verified |
| Care | feed/water/bedding/milking reasons | `careStatus` (`care.ts:402`) | source-verified |
| Aggregator | `buildObservation` | `observe.ts:2931` | source-verified |
| Enabling tool | each notice names a tool (e.g. cooler service, `manage_livestock`) | `registry-livestock-sales.ts:357`, `care.ts` reasons | source-verified |

## Verdict

Functional. The dump notice and hold status disclose cause/severity/deadline before the tank is lost, and the product outlet returns a coded `MILK_HOLD` with an enabling tool.
