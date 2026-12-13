# Stage 2 - Trigger detection

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Signals traced: weather forecast, market reports, events, program/insurance
deadlines, loss and machinery notices, and the decision windows they enable.

## Evidence matrix

| Gate | Result | Signal | Source of truth | Window / deadline | Enabling tool | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Observable | Pass | weather forecast | seeded weather read | dated forecast | `get_weather_forecast` | `src/farmbench/tools/registry/observe.ts:496` | source-verified |
| Observable | Pass | climate regime change | persisted regime | notice on change | `CLIMATE_REGIME_CHANGED -> get_weather_forecast` | `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` | source-verified |
| Observable | Pass | market reports | market close + report rhythm | report calendar | `manage_markets action=calendar/bid`; `MARKET_REPORT -> get_input_market` | `src/farmbench/tools/registry/market-rhythm.ts:48-...`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE` | source-verified |
| Observable | Pass | events | event list with `startTick` / `expiresAtTick` | bounded event window, invariant-checked | `get_events` | `src/farmbench/engine/state/invariants.ts:1564-1580`; `tools/registry/events.ts:49` | source-verified |
| Observable | Pass | paused/overdue work | persisted order status | 21-day auto-cancel cap (`AUTO_CANCEL_PAUSED_DAYS`) | `OVERDUE_ORDER -> get_work_order_resume` | `src/farmbench/engine/scheduler/carry-over.ts:96-106`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE` | source-verified |
| Observable | Pass | machinery loss | condition/fuel state | immediate | `MACHINE_BREAKDOWN/MACHINE_GROUNDED -> repair_machine`, `FUEL_* -> refuel` | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` | source-verified |
| Reachable | Pass | crop maturity | growth stage | before harvest window | `CROP_NOT_MATURE -> advance_one_day` | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` | source-verified |
| Reachable | Pass | lien block | pledged lot | until release | `SALE_REQUIRES_LIEN_RELEASE -> release_lien` | `observe-alerts.ts#NOTICE_TOOL_BY_CODE`; `engine/lender.ts#lienSaleGuard` | source-verified |
| Effective | Pass | decision window | resume gates are validated against observed conditions before a resume, and a closed agronomic window cancels instead of resuming | `resumeConditionsMet` | `set_resume_conditions`, `get_work_order_resume` | `carry-over.ts:160-300,665-770` | source-verified |
| Effective | Pass | imperfect information | cash bids are noisy around the market close, not the true price; forecasts are seeded, not clairvoyant | `cashBidCents` | `manage_markets action=bid` | `src/farmbench/engine/market-rhythm.ts#cashBidCents` | source-verified |
| Recoverable | Pass | rejected pivot trigger | a closed window returns `WEATHER_WINDOW_CLOSED` with the sunk cost preview, not a silent no-op | `autoResumeDecision` | `resume_work_order` | `carry-over.ts:665-735`; `tools/registry/scheduler.ts:1297-...` | source-verified |

## Notes

- Alerts are derived each tick from persisted state and carry an enabling tool
  through one mapping table, so the same trigger seen by the agent is the one
  the engine acts on.
- No trigger was exercised at runtime; whether an alert always appears before
  onset is a timing property this source read cannot prove.
