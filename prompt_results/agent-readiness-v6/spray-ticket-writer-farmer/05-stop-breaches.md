# Stage 5 — Stop breaches

**Question:** can the agent compare its ticket cutoff with field weather before and during execution, stop or rebook safely, and what happens when the pass is worked through anyway?

**Outcome: Partially functional.** The breach comparison, pricing, violation and notice exist and are reachable. Before completion the agent only has the manual `get_spray_stop_status` check: the scheduler's mid-run pause is gated behind the strict ticket flag, and the default zoned path skips the breach pricing entirely.

## Trace

| Step | Symbol | Detail |
|---|---|---|
| Weather read before booking | `spray-ticket-terms.ts#weatherForSprayStop` (L245) → `fieldWeather(dailyWeather(seed, day), seed, fieldId, day)` | returns `{windKph = windMs*3.6, precipMm}` |
| Comparison | `spray-ticket-terms.ts#sprayStopBreach` (L260) | `windKph > windKphMax` → `'wind'`; `precipMm > rainRisk` → `'rain'`; no rule → no breach |
| Read-only status tool | `observability.ts#getSprayStopStatus` (L2976-3053) | returns `{weatherDay, stopRule, breach, workWindow, enablingTool}`; accepts `fieldId`, optional `completionDay`, optional caller `stopRule` |
| Mid-run pause (strict only) | `scheduler/index.ts#strictStopRuleBreach` (L625) → `pauseOnStopRuleBreach` (L647) | returns non-breach unless `order.strictTicketPolicy === true`; pauses with reason `'weather'`, `STOP_RULE_BREACHED` effect, `enablingTool: 'reschedule'` |
| Completion pricing | `spray-ticket-terms.ts#priceSprayStopBreach` (L285) | `recordViolation(kind:'spray_drift')` → `applySprayDriftComplaints(..., driftMultiplier)` → returns `stopCostHours: 2` |
| Cash rebook | `crop-operations.ts#applySprayWorkOrder` (L1281-1360) | `stopPenaltyCents = stopCostHours * SPRAY_STOP_HOURLY_COST_CENTS (1500)` = 3,000 c; debits `crop_protection`, credits `cash`; notice `NOTICE-SPRAY-STOP-BREACH-<order>` (`SPRAY_STOP_BREACH`) |
| Night compliance | `compliance.ts#recordSprayStopBreachViolations` (L936) called from `#sweepComplianceFilings` (L347) | maps each `SPRAY_STOP_BREACH` notice to a `spray_stop_breach` violation, one per field/day |
| Complaint routing | `applySprayDriftComplaints` (see stage 4) | same neighbour complaint / standing chain |
| Rebook path | `spray_field` again (new order) or `activate_work_order` / `resume_work_order` | non-destructive retries; refusal codes preserve state |

## Can the agent stop mid-run?

- **Strict ticket mode:** yes — the scheduler re-checks the cutoff before dispatch and at activation (L1086-1096, L1440-1455), pauses the order (`paused_weather`), emits `STOP_RULE_BREACHED` with `enablingTool: 'reschedule'`, and leaves the order resumable (`resume_work_order`).
- **Default mode:** no scheduler check. The agent must interleave `get_spray_stop_status` between ticks; if it does not, the pass completes and the breach is priced afterwards. The strict path itself is only reachable when `strictTicketPolicy` is set (via `strict`, ST-12).

## Evidence matrix

| Claim | Class | Anchor |
|---|---|---|
| Stop comparison uses field weather, not regional | source-verified | `weatherForSprayStop` calls `fieldWeather` (`spray-ticket-terms.ts:245-257`) |
| Stop breach is non-destructive to refuse/resume | source-verified | `pauseOnStopRuleBreach` uses `pauseWorkOrder`; no ledger/state mutation on pause |
| Breach pricing books a 3,000 c rebook and a violation | source-verified | `crop-operations.ts:1290-1360`; `SPRAY_STOP_HOURLY_COST_CENTS = 1500` (L132) |
| Breach notice is once-keyed per order | source-verified | `NOTICE-SPRAY-STOP-BREACH-${order.id}` guard (`crop-operations.ts:1301-1319`) |
| A breach also produces a Night `spray_stop_breach` violation | source-verified | `compliance.ts:936-965` |
| Mid-run pause requires strict ticket policy | source-verified | `strictStopRuleBreach` early return at `scheduler/index.ts:632-637`; flag set only in `withStrictTicketPolicy` |
| `get_spray_stop_status` does not read an order's cutoff | source-verified | `observability.ts:2990-3003` reads only caller args |
| The breach path is skipped on zoned openings | source-verified / source-derived | same completion gate as ST-01 |
| One breach yields two violations | source-verified | `priceSprayStopBreach` (`spray_drift`) + `recordSprayStopBreachViolations` (`spray_stop_breach`) (ST-13) |

## Verdict detail

- **Visible before booking**: yes (`get_spray_stop_status`, `get_observation`).
- **Stoppable mid-run**: only under strict ticket mode; otherwise the agent must poll manually.
- **Priced after the fact**: yes — 3,000 c rebook + drift complaint + `spray_drift` violation + Night `spray_stop_breach` violation — but only on the unzoned settlement path.
- **Recoverable**: pause/resume, cancel + rebook and `activate_work_order` all return specific codes and preserve state.
