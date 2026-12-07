# Stage 2 — Stop rules

Do rain or wind genuinely trigger a stop? `weatherForSprayStop`, `sprayStopBreach`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `stopRule` accepted by spray work-order creation and by `get_spray_stop_status` |
| Reachable | Yes | optional ticket field parsed by `extractSprayTicketFields` |
| Executed | Yes | compared at completion and at dispatch |
| Effective | Yes | breach changes state (violation, complaint, notice, cash) |
| Observable | Yes | `get_spray_stop_status` + `STOP_RULE_BREACHED` emission |
| Settled | Yes | breach priced in stage 3 |
| Repeatable | Yes | seeded weather is deterministic per seed/day/field |

## Trace

- Tool/schema: `stopRule` is one of `SPRAY_TICKET_PRECISION_FIELDS` (`src/farmbench/engine/spray-ticket-terms.ts:35`), parsed by `parseSprayStopRule` (`:437`) through `extractSprayTicketFields` (`:528`) and written into the work-order effect data by `sprayTicketEffectFields` (`:574`).
- Registration/availability: the spray work-order tool path in `src/farmbench/tools/registry-work-orders.ts`.
- Handler: `weatherForSprayStop` reads field weather from `dailyWeather` + `fieldWeather` and converts m/s to kph (`src/farmbench/engine/spray-ticket-terms.ts:247`). `sprayStopBreach` flags `wind` when `windKph > windKphMax` and `rain` when `precipMm > rainRisk` (`:262`).
- Engine mutation: none in these two functions (pure comparison).
- Scheduler/Night caller: `strictStopRuleBreach` in the scheduler calls both (`src/farmbench/engine/scheduler/index.ts:639`) and `pauseOnStopRuleBreach` pauses the order (`:998`, `:1310`) when `strictTicketPolicy === true`.
- Persisted state/invariants: the ticket cutoff lives on the work order's `effectData.stopRule`.
- Observation/alert: scheduler emits `STOP_RULE_BREACHED` with `reschedule` as the enabling tool (`src/farmbench/engine/scheduler/index.ts:1001`).
- Ledger/NAV: none at this stage.
- Source symbols: `src/farmbench/engine/spray-ticket-terms.ts:247`, `:262`, `:437`; `src/farmbench/engine/scheduler/index.ts:627`.
- Evidence class: `source-verified`.

## Notes

The comparison is at day granularity: `precipMm` is the day's total and wind is the day's field wind, so a stop is "today exceeded the cutoff", not "the pass was rained on at hour H". That is a defensible simplification but means a short shower after a completed pass does not itself breach (Low; see stage 6). Wind cutoff is in kph while labels elsewhere use mph (`DRIFT_MIN_WIND_MPH`), an agent-facing unit mismatch worth noting.
