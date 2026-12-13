# Stage 5 - Stop breaches

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** A breach is observable before booking, can pause a
strict order mid-flight, and is priced at completion with a notice, a
violation and a compliance follow-up. But the cutoff is the agent's own
number, the pause exists only under the caller-selected strict flag, and the
pause message advises raising the cutoff.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Observable before | `get_spray_stop_status` | order 1.96, `*` | `observability.ts:2825-2908` | none | - | caller cutoff only | breach reasons | - | `getSprayStopStatus` | source-verified |
| Executed during | strict pause at dispatch | `strictTicketPolicy` | `strictStopRuleBreach` | pause `paused_weather` | `runScheduler` | `pausedReason: STOP_RULE_BREACHED` | emit `STOP_RULE_BREACHED`, `enablingTool: reschedule` | - | `src/farmbench/engine/scheduler/index.ts:643-676, 1068-1085` | source-verified |
| Executed during | strict pause at activation | same | same | same | `runScheduler` | same | same | - | `scheduler/index.ts:1390-1416` | source-verified |
| Executed after | completion breach | - | `priceSprayStopBreach` | `recordViolation('spray_drift')` + complaint route | `applySprayWorkOrder` | notice + violation | `SPRAY_STOP_BREACH` | 2 h x 1,500 c debit | `spray-ticket-terms.ts:287-339`; `crop-operations.ts:1227-1294` | source-verified |
| Settled | compliance follow-up | - | `recordSprayStopBreachViolations` | `spray_stop_breach` violation | `sweepComplianceFilings` Night | `extendedSystems.compliance.violations` | inspection lottery | possible fine | `src/farmbench/engine/compliance.ts:876-897, 320` | source-verified |
| Recoverable | resume | `resume_work_order` | - | rebinds operator | carry-over | - | - | - | `scheduler.md#Carry-over and resume`; `scheduler/index.ts:1077-1080` | source-verified |

## Trace

- **Before.** `get_spray_stop_status` formats the caller cutoff and compares
  it to `weatherForSprayStop` for the requested day, returning
  `breach.reasons` and an enabling tool (`observability.ts:2847-2903`). It
  never reads a booked order's cutoff.
- **During.** On every dispatch pass `strictStopRuleBreach` checks
  `order.effectData.kind === 'spray_field'`, a defined `stopRule` and
  `order.strictTicketPolicy === true`; only then does it compare the cutoff
  to the day's field weather (`scheduler/index.ts:643-663`). A breach calls
  `pauseOnStopRuleBreach`, which pauses as `paused_weather` and releases the
  operator (`scheduler/index.ts:665-676`; `work-orders.ts:799-822`). The
  emitted message tells the agent to "reschedule or raise the ticket cutoff
  then resume_work_order" (`scheduler/index.ts:1076-1080`).
- **After.** Completion always calls `priceSprayStopBreach`
  (`crop-operations.ts:1227-1236`). On a breach it records a `spray_drift`
  violation, routes complaints with the ticket multiplier, and returns
  `SPRAY_STOP_COST_HOURS` (=2) (`spray-ticket-terms.ts:311-338`). The caller
  posts `2 x SPRAY_STOP_HOURLY_COST_CENTS (1,500) = 3,000 c` from
  `crop_protection` to cash and emits one `SPRAY_STOP_BREACH` notice keyed by
  order id (`crop-operations.ts:1237-1294`).
- **Compliance.** At Night `sweepComplianceFilings` first calls
  `recordSprayStopBreachViolations`, which parses the field id from the
  notice message and records one `spray_stop_breach` violation per field and
  day (`compliance.ts:320, 864-897`). The inspection lottery can then fine it.
- **Recovery.** A paused order carries no resume conditions from this pause
  path, so it waits for `resume_work_order` (which re-binds and re-checks the
  operator) or the carry-over auto-cancel; the completion path is
  non-destructive and leaves the order complete.

## Findings

- **SP-03 (Medium).** The cutoff is caller-declared and unbounded: wind and
  rain maxima only need to be finite and non-negative
  (`spray-ticket-terms.ts:456-476`). An agent can write `windKphMax: 999` and
  never breach, and nothing cross-checks the cutoff against the label wind
  authority, rainfast interval or the observed forecast. The stop-rule term
  therefore prices only self-imposed discipline.
- **SP-08 (Medium).** The pause advice says to "raise the ticket cutoff",
  which is the opposite of stop discipline and leaves no audit trail of the
  raised value (`scheduler/index.ts:1078-1079`). Fix: advise rescheduling,
  and require a recorded amendment if a cutoff is changed.
- **SP-09 (Low).** The strict pause is a caller flag
  (`strictTicketPolicy`, set only by `ticketPolicy: 'strict'` at booking,
  `registry-work-orders.ts:145-164, 1920, 2138`); a normal ticket is worked
  through and priced afterwards, so the agent cannot rely on the engine to
  stop it.
