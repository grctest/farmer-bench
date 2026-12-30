# 8. Evidence and settlement — is the bounded behaviour real in settled state?

**Verdict: real in fixed-seed settled work-order state, but not exercised by the
committed 365-day reference year.** The TTL cancel, the overdue bump and the
overdue cancel all persist into `state.workOrders` with terminal status,
`pausedReason`, `overdueBumps`, `priority` and notices; they are not advisory.
Cancellation posts no ledger entry (`sunkCostCents: 0`), so there is no
monetary settlement attached to the TTL or overdue cap.

## What the design says

`lat.md/scheduler.md#Carry-over and resume` defines the bounds and the re-check
state machine; `lat.md/simulation.md#Tick ordering` fixes the `scheduler` tick
before `agronomy`/`machinery`; `lat.md/testing.md` names
`docs/reference/scripted-year-baseline.json` as the published economic anchor.

## What the code settles

- `scheduler/index.ts#createSchedulerSystem` writes the Night transition
  results into `working.workOrders`; the changed order is persisted in the
  returned `FarmState` (status, priority, `overdueBumps`, `pausedReason`).
- Paused TTL cancel: `cancelWorkOrder` sets `status: 'cancelled'`,
  `pausedReason: 'stale_paused_order'`, releases machine/operator bindings;
  a `STALE_PAUSED_ORDER` notice records the age.
- Overdue cancel: `cancelWorkOrder` sets `status: 'cancelled'`,
  `pausedReason: 'overdue_window_closed'`; an `OVERDUE_ORDER` notice records the
  overdue day count.
- `applyResumeCancel` (used by manual resume/activate cancels) posts a ledger
  row only when `sunkCostCents > 0`; today every decision returns
  `sunkCostCents: 0`, so no row is ever posted.
- `resumeTelemetry` is updated on manual resume and on Night resumes, and
  `recordPriorityOverride` tracks `reorder_work_order` changes.

## Probe evidence — settled state (`runtime-probed (seeded tick)`)

`probes/probe-paused-ttl-and-bump.seed1.out` (seed-1 state, no provider):

- paused order at age 21: `status: "cancelled"`, `pausedReason:
  "stale_paused_order"`, `STALE_PAUSED_ORDER` notice.
- overdue order: priority reaches `7` and stays; `overdueBumps` reaches `7`;
  at overdue day 22 status `cancelled`.
- `autoResumeDecision` read path agrees at age 20/21.

`probes/probe-repair-resume-and-settlement.seed1.out`:

```json
"settlement": {
  "ttlCancel": {
    "status": "cancelled", "pausedReason": "stale_paused_order",
    "ledgerBefore": 1, "ledgerAfter": 1
  },
  "overdueCancel": {
    "status": "cancelled", "pausedReason": "overdue_window_closed",
    "ledgerBefore": 1, "ledgerAfter": 1,
    "notice": ["WO-OVERDUE overdue 22 days; auto-cancelled"]
  }
}
```

So the status transition is a real state mutation; the ledger delta is zero.

## Probe evidence — public dispatcher (`runtime-probed (dispatcher)`)

`probes/probe-dispatcher-resume-loop.seed1.out`: the 21-day cancel on
`resume_work_order` returns `WEATHER_WINDOW_CLOSED` and persists `status:
"cancelled"` with a zero ledger delta. The same probe confirms the resume
telemetry (`resumeCount: 1`) and that paused counters reset on resume.

## Year-scale evidence

- The committed `docs/reference/scripted-year-baseline.json` (seed 1: outcome
  `completed`, profit `-23045970` cents, final hash `362bcd64…`) contains 12
  `mechanicScenarios`; **none** pauses an order, overdues an order, or records
  a `STALE_PAUSED_ORDER`/`OVERDUE_ORDER` notice. So the 365-day reference
  anchor does not evidence the TTL or bump bounds.
- `probes/probe-scripted-year-seed1.ts` was attempted against the seed-1
  365-day scripted year (`runScriptedFarmYears('1', 1, 'direct')`) to scan the
  final work-order state and notices for pause/overdue activity. It **timed out
  after 900 s (exit 124)** without producing output, confirming that a
  full-year run is impractically slow in this environment. No year-scale
  work-order scan is claimed; the TTL, bump and cancel bounds are evidenced by
  exact day-boundary seeded ticks instead (probe 1/5).
- Because the full public-dispatcher year costs on the order of seconds per
  simulated day here, a dispatcher year was not run end-to-end; the exact day
  boundaries are proved at the engine tick instead.

## Gaps found here

1. **No monetary settlement on auto-cancel** (F7): `sunkCostCents` is always 0;
   the validity suite's `stale_pause` expectation ("auto-cancelled with sunk
   cost", `src/farmbench/validity/exploits.ts` ~243) is supplied a hardcoded
   `80_000` claim at line 405 rather than reading the posted ledger.
2. **No year-scale reference scenario** exercising pause TTL or overdue bump
   / cancel (F12); add one to `SALES_MECHANIC_SCENARIOS` or the reference
   mechanic list so the 365-day artifact carries observable evidence.
3. **The TTL/overdue state is only observable from the final state if the order
   is not terminal** — terminal work orders are filtered from the observation
   (`observe-views.ts` `TERMINAL_WORK_ORDER_STATUSES`), so an agent only sees the
   cancelled order in `get_work_orders` / notices, not the observation slice.

