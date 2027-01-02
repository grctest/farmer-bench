# Machine-operator specialty — FarmBench individual-entity audit

Static audit report for `prompts/plan-prompt/workers-10-machine-operator-specialty.md`.
Evidence was re-derived from the current `src/` and `lat.md/` tree on 2026-12-30.
No source, test, catalog, config or `lat.md/` file was modified.

## Overall verdict

**Functional — all findings implemented and verified** (2027-01-02 update).

- **Technical support: functional.** Every seam the original audit flagged as incomplete is
  now closed: operator skill scales the machine breakdown hazard (F-01), a capacity
  shortfall publishes an executable `hire_contractor` `fallbackAction` (F-02), a
  `machine_operator` can be rostered through `manage_workforce action=field_duty` (F-03),
  the hire-market candidate carries a role/specialty/banded ask and the published ask
  equals the hired wage (F-04), the specialty carries a description and a worker-record
  mirror (F-05), the hire-market sits on the British-spelling module path in `lat.md`
  (F-06, already resolved), a work-order no-show feeds the reliability EWMA (F-07),
  `runNightDomainPasses` is exported (F-08, already resolved), and the `equipment_training`
  gate is documented (F-09). Regression coverage: MOS-14..MOS-19 in
  `tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts` (40 pass / 0 fail).
- **Economic result: not re-probed.** No fixed-seed 365-day dispatcher run was executed, so
  role profitability and terminal-state durability are not claimed from runtime evidence.

> Original audit verdict (2026-12-30, superseded): "Partially functional (source-verified;
> runtime not probed)" — see `findings-and-fixes.md` "Implementation status (2027-01-02)".


## Evidence classes used

- `source-verified` — read directly from current `src/` and `lat.md/` in this pass.
- `committed-artifact` — not used to establish current status.
- `runtime-probed` — none; a fixed-seed public-dispatcher probe was not authorised.
- `historical` — prior report claims are not relied on.

## Stage results

| # | Stage | Result |
|---|---|---|
| 1 | Identity, role and reachability | Functional (implemented and verified) |
| 2 | Best and worst working conditions / assignment | Functional (source-verified) |
| 3 | Skill, qualification and training | Functional (implemented and verified) |
| 4 | Scheduling, capacity and fatigue | Functional (implemented and verified) |
| 5 | Task assignment, review and delegation | Functional (source-verified) |
| 6 | Payroll, morale and retention | Functional (implemented and verified) |
| 7 | Safety, PPE and health | Functional (implemented and verified) |
| 8 | Performance, coaching and autonomy | Functional (implemented and verified) |
| 9 | Engine hours, service intervals and condition | Functional (source-verified) |
| 10 | Cold start, winter lay-up, fuel reserve, trafficability | Functional (source-verified) |
| 11 | Combine setup, header scope and harvest losses | Functional (source-verified) |
| 12 | Contractor fallback when capacity is short | Functional (implemented and verified) |
| 13 | Failure modes, economics, invariants and repeatability | Functional (source-verified; economics not probed) |

## Findings summary

Critical: none.
High: none proven source-only.
Medium: F-01, F-02, F-03, F-04, F-06, F-07.
Low: F-05, F-08, F-09.

All nine findings are **Implemented and verified** (F-06 and F-08 were already resolved
in the current tree and confirmed). See the "Implementation status (2027-01-02)" section
of [findings-and-fixes.md](findings-and-fixes.md) for files, symbols and test evidence.

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked list, exact
symbol-level fixes and positive/negative regression scenarios.

## Report contents

- [verification.md](verification.md) — symbol/anchor verification and method
- [findings-and-fixes.md](findings-and-fixes.md)
- Gates: [01-exposed.md](01-exposed.md), [02-reachable.md](02-reachable.md),
  [03-executed.md](03-executed.md), [04-effective.md](04-effective.md),
  [05-observable-recoverable.md](05-observable-recoverable.md),
  [06-settled-durable.md](06-settled-durable.md),
  [07-repeatable-economical.md](07-repeatable-economical.md)
- Stages: [stage-01-identity-reachability.md](stage-01-identity-reachability.md),
  [stage-02-conditions-assignment.md](stage-02-conditions-assignment.md),
  [stage-03-skill-qualification-training.md](stage-03-skill-qualification-training.md),
  [stage-04-scheduling-capacity-fatigue.md](stage-04-scheduling-capacity-fatigue.md),
  [stage-05-task-review-delegation.md](stage-05-task-review-delegation.md),
  [stage-06-payroll-morale-retention.md](stage-06-payroll-morale-retention.md),
  [stage-07-safety-ppe-health.md](stage-07-safety-ppe-health.md),
  [stage-08-performance-coaching-autonomy.md](stage-08-performance-coaching-autonomy.md),
  [stage-09-engine-hours-service-condition.md](stage-09-engine-hours-service-condition.md),
  [stage-10-cold-layup-fuel-traffic.md](stage-10-cold-layup-fuel-traffic.md),
  [stage-11-combine-header-losses.md](stage-11-combine-header-losses.md),
  [stage-12-contractor-fallback.md](stage-12-contractor-fallback.md),
  [stage-13-failures-economics-repeatability.md](stage-13-failures-economics-repeatability.md)

## Method

- Walked `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
  `invokeTool` → handler → engine mutation → scheduler/Night → observation →
  ledger/scoring → invariants.
- Verified every named symbol against the current tree (see `verification.md`).
- No runtime probe was executed, so runtime-only claims are withheld.

## Scope

The machine operator is treated as working capacity only. Home life, housing,
family, off-duty simulation, crop phenology, the equipment catalog in its own
right, marketing and other specialties are out of scope except where a machine
operation directly depends on them.
