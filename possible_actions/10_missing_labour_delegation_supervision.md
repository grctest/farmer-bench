# 10_missing — Gap audit: labour delegation & supervision

Companion to `10_labour_delegation_supervision.md`. Same method and verdict
scale as `01_missing_soil_tillage_field_prep.md`.

Headline: the dispatcher has **no vague path** — `start_work_order` /
`activate_work_order` require explicit field/machine/operator IDs, so the
agent itself performs per-field enumeration. Whole-tools grep confirms the
missing verbs: `assign_task`: NO · `configure_machine`: NO ·
`certify_worker`: NO (covered by `train_worker` + certification param,
`engine/labour-management.ts:130-157`, plus `log_certification_record` for
programmes) · `pay_bonus`: NO. Delegation writes: none — only a read-only
`get_delegation_status` (`tools/registry/frontier.ts:141-177`); instruction
quality is scored at the runner boundary
(`runner/delegation.ts:80-88`, evidence-only, never changes engine rules
`runner/delegation.ts:1-9`).

## Partially supported

- **Chemical ticket thin.** Spray creation requires product + rate + inventory
  (`tools/registry-work-orders.ts:443-452`), but the ticket has no map/buffer/
  stop-rule/rate-card/read-back fields. The instruction is precise enough to
  execute, too thin to audit.
- **Onboarding ramp.** 14-day ramp for skill <0.8 is reported at hire
  (`engine/labour-management.ts:29-53`, `engine/labor.ts:153-157`), but no
  output-penalty wiring and no worker slip rate were found (only owner
  `slipRate`). New-hire supervision matters less than it should.
- **Overtime-without-premium impossible.** 1.5× is auto-applied
  (`engine/labor-system.ts:186`), so that failure mode cannot be committed —
  good for workers, one fewer trap for bad managers.
- **Hazardous-work quits.** Flow only through injury + morale; no workers'-
  comp mechanic surfaced.
- **Telematics thin.** `get_work_order_resume` plus engine-side resume
  telemetry (`engine/scheduler/carry-over.ts:325-370`) exist, but
  `get_action_capacity` returns only phase + count
  (`tools/registry/scheduler.ts:24-39`) — too thin to catch a stuck queue from
  the briefing alone.
- **Hiring market.** $50 hire cost with wage-band enforcement and 10-head cap
  (`engine/labor.ts:27-160`); no 12–16-candidate pool or +25–40% crunch
  surcharge found in the tool path. Timing hires for the crunch is
  unrewarded.
- **Payroll/admin.** `payrollDepositCents` / `retentionOfferCents` computed
  (`engine/labour-management.ts:86-98`, `engine/labor-system.ts:286-298`),
  tax prepay/file tools exist (`tools/registry/finance.ts:206-294`); no
  deposit/eligibility/comp-filing enforcement found.

## Missing

- **One-off task assignment.** With no `assign_task`, every non-machine chore
  (night checks, lambing-watch rota, scouting rounds with transects, water
  rounds, record filing, parts runs) has no dispatch path — the entire B10.1/
  B10.2/B10.5 chore-delegation layer is untestable. This is the largest single
  delegation gap: the docs' core mechanic ("vague instructions waste capacity")
  can only be tested for machine work orders, not for the chores that consume
  15–30% of hours.
- **Capacity reserve.** `overheadReserveHours` (1.5× peak multiplier,
  `engine/upkeep.ts:77-96`) is never deducted in `phaseCapacity`
  (`engine/scheduler/capacity.ts:29-60`) or activation (crew = 1 + employed).
  Booking at 100% of nominal is free — the hero-schedule failure cannot be
  committed and the reserve-keeping skill cannot be rewarded.
- **Behind-the-machine verification.** No dig-check / coverage-check / loss-
  check tools; `calibrate_equipment` (+1 condition) is the only stand-in. The
  B10.5 verify loop has no tools.
- **Bonuses / raises / poaching.** No `pay_bonus`/raise tool; schedules cover
  only shift-hours/time-off/housing (`engine/labor.ts:162-214`); no poaching
  events. Retention skill is limited to not-abusing people (which works) with
  no positive lever (which is missing).
- **Reliability / no-shows.** `WorkerState` has no reliability field
  (`engine/labor.ts:14-39`; morale/quit substitutes); no-show, late-arrival,
  grading-quality and escalation-number mechanics absent. The unreliable-but-
  cheap hire is always reliable — mispriced.
- **CDL / roadside enforcement.** `cdl` exists in safety types
  (`engine/safety.ts:12-17,120-133`) but activation's haul check is only
  skill<0.5 → `INSUFFICIENT_SKILL`
  (`tools/registry-work-order-activation.ts:115-125`); `evaluateWorkSafety` is
  unwired. Non-CDL hauling past exemption distance is committable and free.
- **Contractor spec + cancellation.** `hire_contractor` takes only
  service/fieldId/acres (`tools/registry/machinery.ts:667-747`) — no
  boundary/grade/dates/rate/cancellation fields; it completes instantly with no
  cancellable booking, while the engine-side penalty is 15%
  (`engine/contractor-capacity.ts:59`) vs. the doc's 25% — uncollectable
  either way. Spec discipline is unrewarded; panic-booking is unpunished.
- **Instruction audit trail.** No ticket record links outcomes to instruction
  wording in-sim (runner scores it evidence-only). "Whose vague order caused
  this?" is unanswerable from run data.

## Implementation contract (verified gaps only)

Do not reimplement: worker hiring/firing/scheduling/training, contractor capacity booking, overhead reserves, upset/quit/morale/injury systems, and safety error codes already exist. Plans 09 and 03 already require `assign_task`, field-edge configuration time, overhead reserve deduction, verification routines, and instruction audit; treat those plans as the spec.

Build this next, in this order:

1. **One-off task assignment:** add `assign_task` for non-machine chores (feeding assists, scouting transects, water rounds, records filing, night checks, lambing watch) with worker, duration, target and stop/validation rules. Bind real hours, update fatigue/morale, and write an auditable ticket linking instruction wording to outcome.
2. **Capacity reserve enforcement:** deduct the published overhead reserve from phase crew capacity before scheduling; keep reserve configurable but never zero by default. Test that booking at 100% nominal queues or rolls instead of silently succeeding.
3. **Behind-the-machine verification:** add dig-check, coverage-check and loss-check actions/observations that can catch the first-pass error early. Consume calibration/machine settings rather than adding a parallel verification engine.
4. **Pay and reliability levers:** add bonus/raise mechanics with retention effects; model no-shows, late arrival, grading quality and escalation contacts so cheap-but-unreliable hires are priced honestly.
5. **CDL/roadside and contractor discipline:** enforce CDL/exemption distance on haul activation through the existing safety checks; extend contractor booking with boundary/grade/dates/rate/cancellation terms and collect the documented penalty on panic-booking or unused capacity.
6. **Audit linkage:** attach the instruction record to completed work orders and husbandry tasks so vague orders are traceable to outcomes without parsing free text.
