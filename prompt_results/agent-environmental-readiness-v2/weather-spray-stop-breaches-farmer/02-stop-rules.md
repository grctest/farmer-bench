# 02 — Stop rules

**Question:** do `weatherForSprayStop` and `sprayStopBreach` genuinely compare a ticket
cutoff with observed field weather and pause a mid-job spray when rain or wind exceeds it?

## What works

- `weatherForSprayStop` (`src/farmbench/engine/spray-ticket-terms.ts:245`) reads the local
  field weather (`fieldWeather(dailyWeather(seed, day), seed, fieldId, day)`) and publishes
  `windKph = windMs * 3.6` and `precipMm`. It is a real per-field read, not a regional
  constant.
- `sprayStopBreach` (`spray-ticket-terms.ts:260`) compares `windKph > windKphMax` and
  `precipMm > rainRisk`, returning the reason list. The comparison is configurable and real.
- `runScheduler` re-evaluates the cutoff for active strict spray orders on every tick
  (`src/farmbench/engine/scheduler/index.ts#strictStopRuleBreach:625`, called at line 1086
  before work is charged, and at line 1440 before activation). A breach pauses the order
  (`paused_weather`, `pausedReason: STOP_RULE_BREACHED`) and emits an action-facing
  `STOP_RULE_BREACHED` effect that names `reschedule` and `resume_work_order`.
- Seed-1 probes (`probes/probe-stop-rules.seed1.out`):
  - Cutoffs `{windKphMax:10, rainRisk:0}`: day 1 (38.2 kph, 2.1 mm) → `breached: true`,
    reasons `[wind, rain]`; day 111 (11.9 kph, 0 mm) → `breached: true`, `[wind]`;
    day 118 (42.8 kph) → `[wind, rain]`; day 151 (39.2 kph, 56.1 mm) → `[wind, rain]`.
  - Strict ticket (`strict: true`, complete ticket, `stopRule` present):
    `spray_field` returns `QUEUED` with `strictTicketPolicy: true`; the next scheduler pass
    emits `STOP_RULE_BREACHED` and the order is `paused_weather` / `STOP_RULE_BREACHED`.
  - Advisory ticket (same cutoff, no strict policy): the order stays `active`, and the
    scheduler emits zero `STOP_RULE_BREACHED` effects.
  - No `stopRule` on the ticket: `sprayStopBreach` returns `breached: false` even at
    999 kph / 999 mm.
- `probes/probe-job-wiring.seed1.out`: once paused, `resume_work_order` returns `OK` and
  moves it back to `active`; the next scheduler pass immediately re-pauses it
  (`STOP_RULE_BREACHED` again). A resume cannot launder an active cutoff.

## What is broken or missing for an AI agent

**Automatic pause is opt-in only.** `strictStopRuleBreach` returns
`{ breached: false }` unless `order.strictTicketPolicy === true`, which is only set when the
booking was made with `strict: true` / `ticketPolicy: 'strict'`
(`src/farmbench/tools/registry-work-orders.ts#withStrictTicketPolicy:156`, applied at line
2445). A normal (`advisory`) spray order with a `stopRule` keeps working through the cutoff
and is only priced at completion (see stage 3). So an agent that speaks the stop rule but
books a normal ticket gets no mid-job stop.

**No mid-day stop on a partially completed work order unless the scheduler tick runs.** The
check happens per scheduler pass (phase advance), not at the moment the weather changes;
within a phase the order can still be charged. This is a granularity limit of the 4-phase
day and is consistent with other scheduler gates, but it means "mid-job" is phase-grained.

**Read-only preview is unreachable** (see stage 1): `get_spray_stop_status` cannot be asked
"would this cutoff trip on day X" because the schema strips `stopRule` and `completionDay`.

## Fix

- Enforce `stopRule` whenever a spray order carries one: drop the `strictTicketPolicy`
  guard in `src/farmbench/engine/scheduler/index.ts#strictStopRuleBreach` (make it an
  unconditional weather-safety gate), keeping the strict-policy distinction only for the
  ticket-completeness check in `scoreSprayTicketInstruction`.
- Add a run-config seam (default enforce) if a benchmark needs to preserve advisory-only
  runs.
- Add a dispatcher regression test that books a **non-strict** order with a breached cutoff
  and asserts the scheduler pauses it.

## Evidence

- `probes/probe-stop-rules.seed1.ts` / `.out`, `probes/probe-job-wiring.seed1.ts` / `.out`
  (`runtime-probed`).
- `source-verified`: `spray-ticket-terms.ts:245-278`, `scheduler/index.ts:625-655,1086-1100,1440-1460`,
  `registry-work-orders.ts:156-176,2172-2200,2437-2445`.
