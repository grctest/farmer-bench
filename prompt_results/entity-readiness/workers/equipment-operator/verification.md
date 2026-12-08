# Equipment operator verification

## Fixed evidence setup
- Seed: 42 · Ruleset: current · Opening: `standard` · Horizon: 365 days
- Runtime behaviour: **not re-probed** (no harness, tests, model provider or lat CLI run).

## Verified (source-verified)
- `operator` is the default hire role; `WorkerState` creation sets morale 75, fatigue 0.
- Wage band enforced per role (`operator` → `machinery` 1800–3200), skill 0.3–2.0, shift ≤12,
  reliability 0.6–0.98, no-show 0–0.4, comp default covered, certs cannot be declared at hire.
- Scheduler gates: specialty floor (machine_operator 0.6), spray certs, haul skill 0.5 + CDL or
  150-mile exemption, spend authority, `workerAvailable` (fatigue ≥90), daily 1.5× cap.
- Overtime priced once at Night; wages settle once; comp claim posts separately.
- Injury and resignation remove availability; coaching/warnings feed performance and skill factor.

## Not verified / could not establish
- Cold-start and calibration gate severity (OPE-03) — only constants and entry points traced.
- Full observation coverage of operator fields.
- A fixed-seed 365-day operator profitability / second-season durability run.

## Commands / queries used
- `rg "operatorQualifiedForOperation|SPRAY_REQUIRED_CERTIFICATION|WPS_REQUIRED_CERTIFICATION|FIELD_WORK_MIN_SKILL"`
- `rg "hire_worker|...|set_autonomy_policy"` over `tools/registry`
- Direct reads: `engine/labor.ts`, `engine/labor-system.ts`, `engine/scheduler/index.ts`,
  `engine/scheduler/capacity.ts`, `engine/task-assignments.ts`, `engine/workforce.ts`,
  `engine/worker-performance.ts`, `engine/crew-morale.ts`, `engine/labour-management.ts`,
  `engine/labour-ramp.ts`, `catalog/data/labour/labour.json`, `tools/registry/labor.ts`,
  `tools/registry/labor-payroll.ts`.

## Evidence-class summary
- source-verified: all findings and stage claims.
- committed-artifact / runtime-probed: none.
- historical: prior OPE-01/04/05 caveats were used only as pointers and re-derived.

## Enhancement pass

Re-verified source-first against the current tree with read/grep/glob only (no harness, no
dispatcher probe, no `bun test`, no lat CLI).

- Confirmed: OPE-01 (`labour-management.ts:139-145`; `labor.ts:440-452`), OPE-02
  (`scheduler/index.ts:312-320`; `labor.ts:481,509-542`), OPE-04 (`labor-system.ts:212,283,487`;
  `labour.json:3-24`).
- Corrected: OPE-03 - cold start is a live pre-bind refusal (`machine-capability.ts:266-284`);
  calibration is advisory (`work-orders.ts:380`; `observe-alerts.ts:3276-3280`).
- Invalidated: none. New: none.
- Grep queries used: `ROLE_WAGE_BAND|WAGE_OUT_OF_BAND`; `lastProgressHours`;
  `workerWithinDailyShiftCap|withinOperatorDailyShiftCap|recordOperatorHoursWorked`;
  `cold|calibrat|COLD_START|COLD_WEAR`; `rollInjury|rollWorkerIllness|runNightDomainPasses`.
- Direct reads: `engine/labour-management.ts:1-165,610-770`, `engine/labor.ts:430-599`,
  `engine/scheduler/index.ts:270-400`, `engine/scheduler/machine-capability.ts:200-330`,
  `tools/registry/labor.ts:320-560`, `catalog/data/labour/labour.json`.
- Evidence classes this pass: source-verified for every disposition; committed-artifact 0;
  runtime-probed 0; historical 0.
