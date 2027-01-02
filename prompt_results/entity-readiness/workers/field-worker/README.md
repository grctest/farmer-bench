# Prompt: The field worker (FarmBench individual-entity audit)

Static audit report for `prompts/plan-prompt/workers-04-field-worker.md`, re-derived from
the current tree on **2026-12-30**. No `agent-readiness*`, `code-quality*`, sales or
environmental audit was used to establish current status. Evidence is source-first, with
committed test files cited as `committed-artifact` and prior reports only as `historical`.

## Verdict

**Fully functional on the audited field-worker loops** — every field-worker loop is wired
to a live engine caller in current source, and the wage band, ramp, fatigue, injury,
payroll and soil-test latency paths trace end-to-end. All six findings from the
2026-12-30 audit (FW-01..FW-06) are now closed and covered by regression tests in
`tests/unit/entity-readiness/workers-field-worker.test.ts` (35 tests, run on 2027-01-02,
all passing). See the "Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md).

- Technical support: **implemented; defect list empty** (FW-01..FW-06 closed).
- Economic result: **not re-probed**; no fixed-seed 365-day run was executed here, so no
  economic viability claim is made.

## Evidence classes used

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | read in the current tree on 2026-12-30 | every stage claim below |
| `committed-artifact` | `tests/unit/entity-readiness/workers-field-worker.test.ts` (FW-01..FW-10, 22 tests) and other committed tests | coverage pointers only; not proof of today's behaviour |
| `historical` | the 2026-12-28 prior report and prompt notes | prior finding ids only |
| `runtime-probed` | **none** | — |

Audit metadata: seed = none used (no probe); ruleset = standard; opening scenario =
`standard` (canonical); horizon = 365 days for source-arithmetic claims only. No `bun test`,
check chain or live provider was run.

## Gate summary (section-3 gates)

| Gate | Result | Notes |
|---|---|---|
| Exposed | pass | one `hire_worker`/`manage_workforce`/`assign_task`/`pay_payroll`/`soil_test` entry each; provider-visible; schema covers action args |
| Reachable | pass | field band 1500–2600c enforced; `hire_worker` accepts a `specialty` and the hire response publishes any remaining specialty/certification/PPE gate (FW-04 closed); published market asks are clamped into the shared band envelope (FW-05 closed) |
| Executed | pass | dispatcher → handler → engine mutation chain lives; scheduler binds `FIELD_WORK_MIN_SKILL` |
| Effective | pass | crop/soil state, fatigue, ramp capacity, injury and payroll are real state writes |
| Observable and recoverable | pass | readiness publishes role/skill/fatigue/hours/wage/no-show/ramp; ramp days follow the onboarding phase (FW-02 closed); `soil_test` rejection names the tool that clears the block (FW-01 closed); approved leave survives a shift edit (FW-06 closed); `verify_task` reviews any bound work order (FW-03 closed) |
| Settled and durable | pass | wages settle once at Night + `pay_payroll`; soil-test result settles on the 1–3 day clock; invariants include worker id uniqueness |
| Repeatable and economical | **not verified** | no 365-day fixed-seed run |

## Findings summary

| Id | Severity | Finding | Status (2027-01-02) |
|---|---|---|---|
| FW-01 | High | `soil_test` OPERATOR_EXHAUSTED `enablingTool` ternary is inverted | Implemented and verified |
| FW-02 | Medium | `crewPayRampProjection` passes the day phase, not the onboarding phase, to `onboardingRampDaysRemaining` | Implemented and verified (already current at HEAD) |
| FW-03 | Medium | `verify_task` cannot review non-haul field work orders (`UNKNOWN_TASK`) | Implemented and verified |
| FW-04 | Medium | `field` hire with no specialty cannot bind specialty-mapped work orders | Implemented and verified |
| FW-05 | Medium | `get_hire_market` publishes wage asks above the role band | Implemented and verified |
| FW-06 | Low | `set_worker_schedule` zeroes `timeOffDays` when only `shiftHours` is changed | Implemented and verified (already current at HEAD) |

See [findings-and-fixes.md](findings-and-fixes.md) → "Implementation status (2027-01-02)" for
the per-finding files, symbols, tests and behaviour changes.

## Report contents

- [verification.md](verification.md) — anchor table, source inventory, what was and was not run
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios
- Gate documents: [01-exposed.md](01-exposed.md), [02-reachable.md](02-reachable.md),
  [03-executed.md](03-executed.md), [04-effective.md](04-effective.md),
  [05-observable-recoverable.md](05-observable-recoverable.md),
  [06-settled-durable.md](06-settled-durable.md),
  [07-repeatable-economical.md](07-repeatable-economical.md)
- Stage documents:
  [stage-01-identity-and-hire.md](stage-01-identity-and-hire.md),
  [stage-02-assignment-and-conditions.md](stage-02-assignment-and-conditions.md),
  [stage-03-skills-certifications-training.md](stage-03-skills-certifications-training.md),
  [stage-04-ramp-capacity-fatigue.md](stage-04-ramp-capacity-fatigue.md),
  [stage-05-assignment-review-authority.md](stage-05-assignment-review-authority.md),
  [stage-06-payroll-morale-retention.md](stage-06-payroll-morale-retention.md),
  [stage-07-safety-ppe-health.md](stage-07-safety-ppe-health.md),
  [stage-08-performance-coaching-autonomy.md](stage-08-performance-coaching-autonomy.md),
  [stage-09-duties-and-state-interactions.md](stage-09-duties-and-state-interactions.md),
  [stage-10-failure-modes.md](stage-10-failure-modes.md),
  [stage-11-observation-and-enabling-tool.md](stage-11-observation-and-enabling-tool.md),
  [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md)

## Method

Start at `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`), follow
`providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`,
`validateToolArgs`/`normalizeToolArgKeys` and `invokeTool`
(`src/farmbench/runner/dispatcher.ts#invokeTool`), then trace
handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
Every stage document carries an evidence matrix and the full trace. Read-only audit:
no file under `src/`, `tests/`, `catalogs`, config or `lat.md/` was modified.
