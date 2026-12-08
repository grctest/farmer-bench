# Stage 7 - Observation and alerts

## Verdict: partially functional

Windrow alerts (turn-due, cured) are live and actionable. The shared freeboard
alert remains unreachable, and `get_waste_status` is an operations view rather
than a compost view.

## Evidence matrix

| Surface | Payload | Enabling tool | Source | Evidence |
| --- | --- | --- | --- | --- |
| `manureAlerts` turn-due | windrow id needs turning | `manage_manure` | `manure-storage.ts:1200-1211` | source-verified |
| `manureAlerts` cured | windrow ready | `manage_manure` | `manure-storage.ts:1191-1199` | source-verified |
| `manage_manure action:status` | windrow feedstock, turns, temp, cured | n/a | `registry/manure-storage.ts:154-171` | source-verified |
| freeboard alert | unreachable | `manage_manure` | `manure-storage.ts:1143-1168` | source-verified |

## Trace

- Turn-due fires when `turnCount < 3` and `now - lastTurn >= 7`, so it is exactly aligned with the `turnCompost` prerequisite.
- The freeboard `else if` cannot fire (see the stockpile audit SP-04 and the CW-04 framing); it is recorded here as CW-04.
- `observe.ts` manure readiness exposes MMP cadence and storage fill but not windrow state; windrow state is only available through `manage_manure action:status`.
