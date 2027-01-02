# The logistics driver — entity-readiness audit

Audit of `prompts/plan-prompt/workers-06-logistics-driver.md`, re-derived from the
current tree on 2026-12-30. Source-only pass: no fixed-seed dispatcher probe was
run, and no test command was executed (per prompt).

## Verdict

**Fully supported and enforced (implementation pass 2026-01-02).**

The `logistics` driver is simulated end to end as *hired, wage-priced working
capacity*: `hire_worker role=logistics` → wage band 1700–3000 ¢/hr →
specialty/skill gate → CDL/exemption gate → 25-short-ton payload, 80,000 lb GVW
(grain + catalog tare) and spring-frost axle gates → `schedule_delivery` →
`haul_load` → operator binding → per-tick hours → Night payroll → observation →
NAV. Every defect raised in the original audit (LOG-01..LOG-12) is implemented
and covered by regression tests in
`tests/unit/entity-readiness/workers-logistics-driver.test.ts` (see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-01-02)).

- **Technical support:** complete. All twelve findings are fixed in code and
  verified by targeted regression tests (`LOG-IMPL-01`..`LOG-IMPL-12`).
- **Economic result:** not established. No 365-day fixed-seed run was executed
  in this environment; hired-hauling economics are kept strictly separate from
  CONTRACTOR hauling.
- **Runtime re-probe:** scoped unit/regression tests executed (see
  [verification.md](verification.md)); no full 365-day dispatcher probe.

_Original audit verdict (2026-12-30, superseded): Partially functional._

The `logistics` driver is simulated end to end as *hired, wage-priced working
capacity*: `hire_worker role=logistics` → wage band 1700–3000 ¢/hr →
specialty/skill gate → CDL/exemption gate → 25-short-ton payload and
spring-frost axle gates → `schedule_delivery` → `haul_load` → operator binding →
per-tick hours → Night payroll → observation → NAV. However, three advertised
road/weight compliance gates are mis-parameterised and the published 0.5 haul
skill floor is unreachable, so a benchmark farmer cannot reason about the
rules exactly as the prompt states.

- **Technical support:** wired with gaps. Every cited tool and symbol resolves
  with a live caller; five material behavioural gaps remain (LOG-01..LOG-05).
- **Economic result:** not established. No 365-day fixed-seed run was executed
  in this pass; only source arithmetic is reported. Hired-hauling economics are
  kept strictly separate from CONTRACTOR hauling.
- **Runtime re-probe:** not performed (no operator authorization obtained).

## Findings (summary)

| Id | Severity | Finding |
|---|---|---|
| LOG-01 | High | All haul weight gates weigh every crop at 56 lb/bu |
| LOG-02 | High | CDL requirement is unreachable (all destinations ≤ 42 km vs 150 mi) |
| LOG-03 | High | Compliance rejections name unregistered enabling tools |
| LOG-04 | Medium | GVW gate compares grain weight only to 80,000 lb (never binds) |
| LOG-05 | Medium | Published `HAUL_MIN_SKILL` 0.5 is shadowed by the 0.6 specialty floor |
| LOG-06 | Medium | `workerSkillFactor` is never consumed by the haul path |
| LOG-07 | Medium | Missed delivery windows never affect the driver's performance |
| LOG-08 | Medium | `buildObservation` blocked-haul hints and queue state are incomplete |
| LOG-09 | Low | `verifyTask` haul review covers `haul` but not `transport_machine` |
| LOG-10 | Low | Handler aliases `destination` / `operator` absent from the exported schema |
| LOG-11 | Low | `runNightDomainPasses` is module-private (cited as a symbol) |
| LOG-12 | Low | `WorkerState.housing` morale modifier contradicts the "no housing" premise |

Full fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

Evidence gate files (prompt §3 preamble):

- [01-exposed.md](01-exposed.md)
- [02-reachable.md](02-reachable.md)
- [03-executed.md](03-executed.md)
- [04-effective.md](04-effective.md)
- [05-observable-recoverable.md](05-observable-recoverable.md)
- [06-settled-durable.md](06-settled-durable.md)
- [07-repeatable-economical.md](07-repeatable-economical.md)

Stage files (prompt §3 stages 1–12):

- [stage-01-identity-and-hire.md](stage-01-identity-and-hire.md)
- [stage-02-assignment-and-conditions.md](stage-02-assignment-and-conditions.md)
- [stage-03-skills-certifications-training.md](stage-03-skills-certifications-training.md)
- [stage-04-scheduling-capacity-queue-fuel.md](stage-04-scheduling-capacity-queue-fuel.md)
- [stage-05-task-assignment-review-authority.md](stage-05-task-assignment-review-authority.md)
- [stage-06-payroll-morale-retention.md](stage-06-payroll-morale-retention.md)
- [stage-07-safety-ppe-health.md](stage-07-safety-ppe-health.md)
- [stage-08-performance-coaching-autonomy.md](stage-08-performance-coaching-autonomy.md)
- [stage-09-duties-and-state-interactions.md](stage-09-duties-and-state-interactions.md)
- [stage-10-failure-modes.md](stage-10-failure-modes.md)
- [stage-11-observation-and-enabling-tool.md](stage-11-observation-and-enabling-tool.md)
- [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md)

- [verification.md](verification.md) — anchor/caller verification and evidence classes.

## Evidence classes used

- **source-verified** — read from the current `src/` and `lat.md/` tree in this pass.
- **committed-artifact** — read from the committed test suite (`tests/...`) or an
  existing report; treated as dated evidence, not proof of today's behaviour.
- **runtime-probed** — not used in this pass.
- **historical** — prior-audit note only (e.g. the "LOG-01..LOG-09 open" caveat).

## Method

- Read `lat.md/` non-test docs plus `README.md` and `CHANGELOG.md`; no `plans/`
  or `deferred/` was used to establish current status.
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `invokeTool` → handler → engine mutation →
  scheduler/Night → `buildObservation` → ledger/scoring → invariants.
- Checked caller counts for every named helper with `rg`.
- No source, tests, catalogs, config or `lat.md/` files were modified.
