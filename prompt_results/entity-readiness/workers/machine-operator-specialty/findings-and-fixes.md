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
