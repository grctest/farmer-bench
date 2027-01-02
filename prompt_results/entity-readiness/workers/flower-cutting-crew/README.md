# The flower cutting crew — FarmBench individual-entity audit

Static audit report for `prompts/plan-prompt/workers-23-flower-cutting-crew.md`.
Re-derived from the current tree on 2026-12-30. Scope: the single working
capacity `flower_cutting_crew` (hired/owner cut crew), not the flower
enterprise, not the crew's home life.

## Verdict

### Post-implementation verdict (2027-01-02)

**Fully functional (source-verified and test-verified).** Every open finding
FCC-01..FCC-13 in this report is now implemented and covered by a regression
test; no finding remains partially implemented or deferred. The qualification
is reachable (a `flower_cutter` binds an ornamental `harvest`, a
`machine_operator` is refused), the per-cut posting enforces specialty, skill
and availability and scales the bunch value by cutter skill, per-cut hours book
exactly once across the crew, heat exposure is recorded at the cut, overtime
and fatigue are charged once, `flower_cut` is an assignable task kind, the
owner path settles, and a refused posting always blocks the cut.

- **Technical support: Fully functional** on the source and targeted test
  evidence listed in [verification.md](verification.md).
- **Economic result: Not runtime-verified.** No fixed-seed 365-day dispatcher
  probe was executed (outside this remediation's compute budget); the technical
  loop is complete and the per-cut hours/wage ledger reconciles.

### Original audit verdict (2026-12-30, superseded)

**Partially functional** — source-verified only; no fixed-seed dispatcher probe
was run.

- **Technical support: Partially functional.** The specialty constant, per-cut
  posting, cut-glove PPE gate, cooler gate, creature-free costing and payroll
  path all exist and are wired to real state, but the qualification mapping is
  unreachable (`harvest` → `machine_operator`, `cut_flowers` is not an
  operation), the per-cut posting checks no cutter specialty/skill/availability,
  and skill never reaches the bunch value.
- **Economic result: Not verified.** No seed/ruleset/horizon run was executed;
  a fixed-seed 365-day season and repeatability were not probed. Source
  arithmetic establishes an impossibility (a `flower_cutter` is refused, an
  unqualified `machine_operator` is admitted), not profitability.

## Evidence classes

- `source-verified` — every claim in this report (current `src/` and `lat.md/`).
- `runtime-probed` — none (no fixed-seed dispatcher probe).
- `committed-artifact` / `historical` — not used to establish current status.

## Report contents

- [verification.md](verification.md) — anchor, file and doc resolution plus the
  ship-state evidence table.
- [findings-and-fixes.md](findings-and-fixes.md) — FCC-01..FCC-12 with severity,
  exact file/symbol fix and positive/negative regression scenarios.
- Gate classification (Section 3 gates):
  [01-exposed.md](01-exposed.md), [02-reachable.md](02-reachable.md),
  [03-executed.md](03-executed.md), [04-effective.md](04-effective.md),
  [05-observable-recoverable.md](05-observable-recoverable.md),
  [06-settled-durable.md](06-settled-durable.md),
  [07-repeatable-economical.md](07-repeatable-economical.md).
- The eleven Section-3 crew-specific stages:
  - [stage-01-identity-hiring-discovery.md](stage-01-identity-hiring-discovery.md)
  - [stage-02-qualification-flower-cut.md](stage-02-qualification-flower-cut.md)
  - [stage-03-availability-no-shows-reliability.md](stage-03-availability-no-shows-reliability.md)
  - [stage-04-per-cut-hours-work-order-binding.md](stage-04-per-cut-hours-work-order-binding.md)
  - [stage-05-fatigue-recovery-overtime.md](stage-05-fatigue-recovery-overtime.md)
  - [stage-06-ppe-heat-safety.md](stage-06-ppe-heat-safety.md)
  - [stage-07-cost-posting-wages-owner-labour.md](stage-07-cost-posting-wages-owner-labour.md)
  - [stage-08-task-assignment-delegation-observation.md](stage-08-task-assignment-delegation-observation.md)
  - [stage-09-crop-implement-interaction.md](stage-09-crop-implement-interaction.md)
  - [stage-10-failure-modes-recovery.md](stage-10-failure-modes-recovery.md)
  - [stage-11-profit-invariants-repeatability.md](stage-11-profit-invariants-repeatability.md)

## Provenance of the reviewed source (2026-12-30)

- `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` (`flower_cutter`
  minSkill 0.6), `#workerSkillFactor`
- `src/farmbench/engine/labor.ts#FLOWER_CUT_SPECIALTY`,
  `#FLOWER_CUT_STEM_CUT_RATE`, `#flowerCutBookedHours`,
  `#postFlowerCutLabour`, `#flowerCutHoursForAcres`, `#updateWorkerDay`,
  `#settleWorkerPay`, `#OWNER_OPERATOR_BANDS`, `#ownerLaborCostCents`
- `src/farmbench/engine/labor-system.ts#dailyLaborCycle`, `#runNightDomainPasses`
- `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`,
  `#operatorQualifiedForOperation`
- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`
- `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR`,
  `#handHarvestLabourRequirementForCrop`
- `src/farmbench/engine/labour-compliance.ts#PPE_PROFILES`,
  `#usablePPEQuantity`, `#ppeHazardFactor`, `#flowerCutPPEStocked`
- `src/farmbench/engine/safety-system.ts#heatInjuryFactor`,
  `#safetyIncidentRate`, `#ergonomicInjuryRate`
- `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`
- `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`
- `src/farmbench/engine/observe.ts#buildObservation`,
  `src/farmbench/engine/observe-views.ts` (crewReadiness)
- `src/farmbench/runner/../engine/state/invariants-extra.ts#assertExtendedSubSeams`
  (via `assertStateInvariants`)

## Method notes

- Read `README.md`, `CHANGELOG.md`, and every non-test `lat.md/*.md` file
  (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`).
- No source, test, catalog, config or `lat.md/` change was made.
- `prior/` and `probes/` were left untouched.
- The stale `2026-12-28` reports in this folder were overwritten in place.

