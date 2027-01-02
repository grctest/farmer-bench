# Findings and fixes

Re-derived from the current tree on 2026-12-30 for
`prompts/plan-prompt/workers-10-machine-operator-specialty.md`.
Evidence class: `source-verified`. No runtime probe was run.

## Open findings

| Id | Severity | Finding | Exact fix |
|---|---|---|---|
| F-01 | Medium | Machine-operator skill does not modulate machine breakdown or wear. `breakdownHazard` / `rollBreakdown` / `applyMachineWear` take condition and hours only; operator skill feeds only harvest-lot value via `workerSkillFactor`. A 0.6 operator and a 1.5 operator drive identical breakdown probability on the same machine. | Thread a bounded skill factor from `operatorQualifiedForOperation`'s bound operator into `breakdownHazard` (and/or `applyMachineWear`) in `src/farmbench/engine/machinery-system.ts`, sourced from `state.labour`/`workerSeams` skill, not a caller label. |
| F-02 | Medium | Contractor fallback is advisory only. When no operator/machine is free the scheduler emits a `CAPACITY_SHORTFALL` notice naming `hire_contractor` (`src/farmbench/engine/scheduler/index.ts`), but never routes or books the order. A capacity gap stays queued until the agent acts. | Add an explicit opt-in scheduler branch that, on capacity shortfall for a service in `CONTRACTOR_SERVICE_FOR_OPERATION`, books via `bookContractor` (with `customHireWindowAvailable` capacity/cash gates) or, at minimum, surface a machine-readable `fallbackAction` field the agent can execute. |
| F-03 | Medium | `setStandingDuty` requires `isCareTask(task)` (`src/farmbench/engine/care.ts#CARE_TASKS`), which contains only livestock/husbandry chores. A `machine_operator` cannot be rostered to a standing field/harvest duty through `manage_workforce action=roster`; only `setSprayStandingDuty` exists as a non-care roster. | Extend the standing-duty seam (or add a `machine_operator` duty kind in `workforce.ts`) so a field operation can be rostered by day/interval with the same attendance roll and day-scoped hours; keep `isCareTask` guard for care duty only. |
| F-04 | Medium | Hire-market/wage-band drift. `hireMarketCandidate` returns `{skill, reliabilityScore, wageAskCents}` with no specialty or role. `hire_worker` then clamps the market ask into the role wage band (e.g. operator→`machinery` 1800–3200c), so the published market ask can differ from the actual wage. The candidate also carries no equipment certification. | Include `role`/default band and `specialty` on the candidate (or expose the band in the market readout), and report the pre-clamp vs post-clamp wage so the published offer equals the hired wage. |
| F-05 | Low | `WORKER_SPECIALTIES.machine_operator` declares a `label`, not a `description`, and specialty is stored only on `WorkerSeamState.specialty` (not on `WorkerState`), so a worker record alone carries no specialty. | Add an explicit `description` alias or document the field as `label`; consider stamping a read-only specialty mirror on `WorkerState` while keeping the seam authoritative. |
| F-06 | Low | Documentation drift: `lat.md/machinery-labor.md` still cites `src/farmbench/engine/labor-management.ts` (American spelling), which does not exist. The live hiring authority is `src/farmbench/engine/labour-management.ts`. | Correct the `lat.md` references to the British-spelling path; do not add a duplicate module. |
| F-07 | Medium | Reliability feedback is standing-duty only. `rollWorkerReliabilityNight` folds only `standingDuties.completions`; work-order attendance (no-show/late at `scheduler/index.ts`) does not update `reliabilityScore`, so a machine operator's dependability never changes from field-work attendance. | Feed work-order attendance results into the same EWMA (`rollWorkerReliabilityNight`) keyed by worker/day so `noShowProbFor` responds to both chore and work-order behaviour. |
| F-08 | Low | `runNightDomainPasses` (prompt anchor `src/farmbench/engine/labor-system.ts#runNightDomainPasses`) is a private function, not exported. It is called internally, so Night advancement is live, but the cited exported symbol does not resolve as exported. | Either export it for provenance parity or fix the prompt/doc anchor to note it is file-internal. |
| F-09 | Low | `equipment_training` is an extra earned-certificate gate for machine operations (`equipmentOperationSafetyGate`), beyond the prompt's specialty-only description. It is a legitimate non-spray gate (not a false spray/WPS gate) and does not collapse the role, but it adds a 6,000c seeded exam requirement that the doc does not call out. | Document `equipment_training` as the machine-operator operating certificate in `lat.md/machinery-labor.md` and the `hire_worker` description so the reachability cost is explicit. |

## Resolved in current source (do not re-report as open)

- Cold start, lay-up and fuel gates are shared pre-bind/activation gates in
  `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`
  returning `COLD_START_REFUSED` / `MACHINE_LAID_UP` / `FUEL_EMPTY` with enabling
  tools.
- Combine setting-window consumers are live (`machine-system.ts` Night pass,
  `crop-completion-harvest.ts`) and persist loss on the lot via
  `combineLossApplied`.
- `workWindowGateForOrder` / `workWindowOperationForOrder` are the exported
  order-level work-window authorities and are consumed by the scheduler and
  activation paths.

## Remaining caveats from the matching audit

- MO-01 (operator skill not modulating breakdown): still open — see F-01.
- MO-02 (advisory contractor fallback): still open — see F-02.
- MO-03 (seam-only role-free specialty): still open — see F-05.
- MO-04 (hire-market/wage-band drift): still open — see F-04.
- MO-05 (Night duty hours): appears addressed in current source —
  `createLaborSystem` applies `dutyHoursForWorkerOnDay` once at Night and
  `orderHours` only on interactive ticks. Not runtime-probed.

## Regression scenarios

For every finding, add a pair of source tests: a positive scenario proving the
fixed behaviour occurs, and a negative scenario proving the guard still refuses
the invalid path.

- F-01: positive — higher-skill operator yields strictly lower breakdown
  probability for the same `(machine, hours, condition)`; negative — an
  unskilled operator is still bounded by the published hazard cap (`<= 0.25`
  standalone).
- F-02: positive — capacity shortfall for `harvest` either books a contractor
  or exposes a fallback action that, when invoked, posts a contractor expense;
  negative — with no contractor capacity the order stays queued with no double
  charge.
- F-03: positive — a rostered machine_operator accrues duty hours on the right
  day and attendance is rolled; negative — a non-employed or wrong-specialty
  worker cannot be rostered.
- F-04: positive — the market readout wage equals the hired wage after band
  clamp, and the candidate exposes a specialty; negative — a caller cannot
  declare a certification at hire.
- F-05: positive — a `WorkerState` read shows a specialty mirror consistent with
  the seam; negative — a seam specialty with no employed worker is rejected.
- F-06: doc-only; add a link-check test that every `lat.md` `src/...ts` path
  exists.
- F-07: positive — a no-show time on a work order lowers the worker's
  `reliabilityScore` and raises `noShowProbFor`; negative — an attended day
  leaves the score untouched.
- F-08: positive — the anchor resolves (or is documented internal); negative —
  no duplicate export is introduced.
- F-09: positive — a worker without `equipment_training` is refused
  (`NOT_CERTIFIED`) for `till`; negative — spray/milking/haul/transport are not
  blocked by the equipment gate.

## Guardrail note

No source, tests, catalogs, configuration or `lat.md/` files were modified by
this audit; all changes above are proposals.

## Implementation status (2027-01-02)

All findings re-verified against the current tree and then implemented or confirmed
already resolved. Every implemented item has a regression test in
`tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts` (MOS-14..MOS-19)
and the whole file passes (`40 pass / 0 fail`).

| Id | Severity | Status | Files / symbols changed | Test evidence |
|---|---|---|---|---|
| F-01 | Medium | **Implemented and verified** | `src/farmbench/engine/machinery.ts` — new exported `operatorSkillBreakdownMultiplier(skill)` (bounded [0.5, 1.5], neutral 1 for an unknown operator); `src/farmbench/engine/machinery-system.ts` — the machinery wear pass now reads the bound operator's persisted `skill` from `state.labour.workers` (`operatingOrder.operatorId`) and scales the `breakdownHazard`/`headerBreakageHazard` probability before `machineBreakdownProbability`. | MOS-14 positive: skill 1.5 multiplier < skill 0.6 multiplier, 1.0/undefined neutral, bounded >= 0.5. MOS-14 negative: `breakdownHazard(condition 0, 10 h)` still `<= 0.25`. |
| F-02 | Medium | **Implemented and verified** (machine-readable fallback action) | `src/farmbench/engine/effects.ts` — `EmitEffect.fallbackAction` and `applyEffects` pass it onto the notice; `src/farmbench/engine/state/record-state.ts` — `NoticeState.fallbackAction`; `src/farmbench/engine/scheduler/index.ts` — the `CAPACITY_SHORTFALL` emit for a mapped contractor operation now carries `fallbackAction: { tool: 'hire_contractor', args: { service, fieldId, acres }, availableCrewDays }`. Executing the published args books the contractor. | MOS-19 positive: till shortfall notice exposes `hire_contractor` + args and `invoke('hire_contractor', args)` returns `OK`. MOS-19 negative: a non-contractor `weed` shortfall carries no `fallbackAction`. |
| F-03 | Medium | **Implemented and verified** | `src/farmbench/engine/workforce.ts` — new `MachineryStandingDutyRecord`/`MachineryStandingDutiesState` seam, `MACHINERY_DUTY_HOURS`, `setMachineryStandingDuty` (requires employed `machine_operator` at the 0.6 floor, available for the round), `workerCommittedToMachineryDuty`, `advanceMachineryStandingDuties` (night rotation + seeded attendance + reliability/morale penalty, called from `advanceStandingDuties`), and `dutyHoursForWorkerOnDay` now counts completed field rounds; `src/farmbench/tools/registry/workforce.ts` — new `manage_workforce action=field_duty` (workerId/assignees, intervalDays, fieldId) and description. | MOS-16 positive: a rostered machine operator gains day-scoped duty hours (or a `DUTY_NO_SHOW` penalty) after the night attendance roll; `manage_workforce action=field_duty` books the roster. MOS-16 negative: wrong specialty → `SPECIALTY_REQUIRED`, unknown id → `UNKNOWN_WORKER`, non-employed → `WORKER_NOT_EMPLOYED`. |
| F-04 | Medium | **Implemented and verified** | `src/farmbench/engine/labour-management.ts` — `HireMarketCandidate` now exposes `role`, `specialty`, `wageAskRawCents`, `wageBand`; `HIRE_MARKET_ROLES`, `hireMarketCandidateSpecialty`; seeded role draw and per-candidate banded ask (published `wageAskCents` remains inside `HIRE_MARKET_WAGE_ENVELOPE`, which is inside every role band, so the published ask equals the hired wage); `src/farmbench/tools/registry/labor.ts` — `hire_worker` defaults `role` to an indexed candidate's advertised role. | MOS-17 positive: every candidate exposes role/specialty/raw ask/band and ask within band; an indexed hire without an explicit role hires at the published ask and follows the candidate role. |
| F-05 | Low | **Implemented and verified** | `src/farmbench/engine/workforce.ts` — every `WORKER_SPECIALTIES` entry now carries a `description` (the `machine_operator` one names `equipment_training`); `setWorkerSpecialty` stamps a read-only `specialty` mirror on the worker record while the seam stays authoritative; `src/farmbench/engine/labor.ts` — `WorkerState.specialty?`. | MOS-18 positive: description contains `equipment_training`; after `setWorkerSpecialty` both the seam and the worker record carry `machine_operator`. MOS-18 negative: `setWorkerSpecialty` on an unknown worker → `UNKNOWN_WORKER`. |
| F-06 | Low | **Confirmed resolved (pre-existing)** | No change needed: `lat.md/machinery-labor.md` already cites `src/farmbench/engine/labour-management.ts`; a `rg -n "labor-management" lat.md/` returns no matches. | `rg -n "labor-management" lat.md/` (no matches); `rg -n "labour-management" lat.md/machinery-labor.md` (resolves). |
| F-07 | Medium | **Implemented and verified** | `src/farmbench/engine/task-assignments.ts` — new `WorkOrderAttendanceRecord`, `MAX_WORK_ORDER_ATTENDANCE_RECORDS`, `recordWorkOrderAttendance`, `ExtendedSystemsState.workOrderAttendance`; `rollWorkerReliabilityNight` folds today's `workOrderAttendance` into the same EWMA as standing-duty completions (no-show = 0 observed); `src/farmbench/engine/scheduler/index.ts` — a `operator_no_show` work-order pause records a no-show attendance row, applied to the returned state before `assertStateInvariants`. | MOS-15 positive: recording a work-order no-show then running `rollWorkerReliabilityNight` lowers `reliabilityScore` and raises `noShowProbFor`. MOS-15 negative: an attended day (no record) leaves the score and state untouched. |
| F-08 | Low | **Confirmed resolved (pre-existing)** | No change needed: `src/farmbench/engine/labor-system.ts#runNightDomainPasses` is exported at line 911 and called internally. | `rg -n "runNightDomainPasses" src/` shows the exported definition plus two live call sites. |
| F-09 | Low | **Implemented and verified** | `lat.md/machinery-labor.md` — documents `equipment_training` as the machine-operator certificate (`equipmentOperationSafetyGate`, 6,000c exam, exempting spray/milking/haul/transport) and the new `field_duty` roster seam; `src/farmbench/tools/registry/labor.ts` — `hire_worker` description names the $60 `equipment_training` exam for a `machine_operator`. | MOS-18 positive: the equipment gate refuses an uncertified `till` while allowing `spray`, `milking`, `haul` and `transport_machine`. |

### Intentional behavior changes

- Machine breakdown probability now depends on the bound operator's skill (F-01): a hand at
  the 0.6 floor sees a ×1.24 hazard, a 1.5-skill hand sees ×0.7, an owner/contractor/unknown
  operator is neutral ×1. Any golden/reference run whose operator skill differs from 1.0
  can shift breakdown timing; no golden was regenerated here (regeneration is out of
  scope for this pass).
- Work-order no-shows now feed the reliability EWMA (F-07), so `noShowProbFor` can drift
  after a missed field day instead of only after a missed care duty.
- New optional state seams (`machineryStandingDuties`, `workOrderAttendance`) are omitted
  by default, and `NoticeState.fallbackAction` is optional, so states without them are
  byte-identical.
- `manage_workforce action=field_duty` is new; `hire_worker` defaults an indexed hire's
  role to the candidate's advertised role when no role is passed.
