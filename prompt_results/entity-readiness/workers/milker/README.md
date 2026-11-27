# Milker specialty — entity readiness audit (index)

Audit target: the `milker` production specialty (`WORKER_SPECIALTIES.milker`, label "Milking and parlor care", `minSkill 0.5`) as one worker capability assigned through `manage_workforce` and consumed by parlour work. Scope is the underlying hired worker and the parlour/milk systems a milking action directly depends on. Home life, housing, family, off-duty time and whole-farm season strategy are out of scope.

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — milking production, quality gates, withdrawal and cash settlement are real; the `milker` specialty itself has no live consumer |
| Economic viability | **Not verifiable** — no fixed-seed milker-specific lifecycle driver or NAV/cash counterfactual exists; the published reference is a scripted crop-and-layer run |

## Findings counts

| Severity | Count | IDs |
|---|---:|---|
| Critical | 1 | MK-01 |
| High | 3 | MK-02, MK-03, MK-04 |
| Medium | 6 | MK-05, MK-06, MK-07, MK-08, MK-09, MK-10 |
| Low | 1 | MK-11 |
| Total | 11 | |

## Evidence policy

- **source-verified** — derived from current `src/` at `file:line` during this audit.
- **committed-artifact** — dated repository artifact (`README.md`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`), not proof of today's runtime behavior.
- **historical** — prior audit (`entity-readiness/animals/dairy-cow`, `agent-readiness-v*/dairy-cull-replacement-farmer`) used only to preserve ID/probe hints; never used to establish current status.
- **runtime-probed** — none. Dispatcher probes are **not** authorized. No `bun test`, no full check chain, no live provider. No source-only claim asserts runtime success.
- Seed/ruleset/opening/horizon of committed reference evidence: scripted crop-and-layer driver, seeds 1–3, standard ruleset, canonical opening, 365 days (`README.md:3-5`, `README.md:44-48`, `CHANGELOG.md:3-9`). No milker-specific seed was run.

## Stage documents

| Stage | Topic | Stage verdict |
|---|---|---|
| [Stage 1](stage-1-identity-and-assignment.md) | Identity, specialty definition, assignment | Partially functional |
| [Stage 2](stage-2-best-worst-and-conditions.md) | Best/worst assignment and working conditions | Partially functional |
| [Stage 3](stage-3-skills-certifications-training.md) | Skills, certifications, training, wage band | Partially functional |
| [Stage 4](stage-4-scheduling-capacity-cadence.md) | Scheduling, capacity, milking cadence | Partially functional |
| [Stage 5](stage-5-task-assignment-review.md) | Task assignment, review/delegation authority | Not functional (for milker) |
| [Stage 6](stage-6-payroll-morale-retention.md) | Payroll, morale, retention | Fully functional (underlying hired worker) |
| [Stage 7](stage-7-safety-ppe-health.md) | Safety, PPE, health gates | Partially functional |
| [Stage 8](stage-8-performance-coaching-autonomy.md) | Performance, coaching, autonomy | Partially functional |
| [Stage 9](stage-9-duties-interactions.md) | Duties and interactions with herds, milk, machines | Partially functional |
| [Stage 10](stage-10-failure-modes.md) | No-show, injury, quit, failed review, gate rejection | Partially functional |
| [Stage 11](stage-11-observation-next-tool.md) | Observation, status, next enabling tool | Partially functional |
| [Stage 12](stage-12-economics-repeatability.md) | Economics, profit, invariants, repeatability | Not verifiable |

Other deliverables: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Seven gates applied

Exposed · Reachable · Executed · Effective · Observable and recoverable · Settled and durable · Repeatable and economical. A stage is fully functional only where every applicable gate passes; unwired helpers, constants and notices are recorded as gaps, not as loops.

## Headline result

`WORKER_SPECIALTIES.milker` is defined, skill-gated at assignment, persisted on `WorkerState.workerSeams.specialty`, and invariant-validated — but no live path consumes it. `SPECIALTY_FOR_OPERATION` contains no milking operation, `WORK_ORDER_OPERATIONS` contains no milking operation, `TASK_KIND_SPECS`/`SPECIALTY_TASK_REQUIREMENTS` contain no milker task, `CARE_TASKS` contain no milking duty, and `manage_livestock action=collect` gates dairy milk only on a parlor machine or serviced robotic milker — with no worker, specialty, skill, fatigue or availability check. The specialty is therefore cosmetic; the milking loop itself runs without it. (source-verified; see MK-01.)
