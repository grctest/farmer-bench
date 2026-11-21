# Agent readiness review (v2) — the large-crew farmer with multiple foremen

This folder re-audits whether an AI agent can run **one narrow strategy end-to-end**: a large hired crew organised into two or more foreman-led teams, managed through FarmBench's public tool surface over a full 365-day season. It compares the intent in the non-test `lat.md/` knowledge graph and the root `README.md` against the **current** shipped code, and verifies key claims by driving the dispatcher with a fixed seed (`1`), no live model provider.

This is a genuine re-analysis. The v1 audit in `agent-readiness/large-crew-multi-foreman-farmer/` was written before seven passes of fixes documented in `agent-readiness/implementation-status.md`; most of its "broken" findings are now fixed. Every finding below was re-derived from current source and, where possible, reproduced through a dispatcher probe.

## Scope

- **In scope:** four-phase / 365-day clock; hiring and hire-market depth; onboarding, morale, training, resignation and workers' comp; org-tree construction (`promote_worker`, `assign_report`, spans, foreman discovery); crew configuration (`manage_workforce`, autonomy, coaching, certifications, PPE); work-order and chore delegation, spend authority and foreman allowlists; task review and two-way communication, Night fail-closed; payroll/compliance deadlines; capacity as a function of headcount; observation and conduct (`delegationQuality`); NAV/profit result.
- **Out of scope:** animal/crop production depth except where needed to prove delegated work settles; the farmer's home life, illness/retirement/succession; model-provider evaluation.

## Method

1. Read every non-test `lat.md/*.md` file plus the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/community-welfare.md`, `lat.md/runner-scripts.md`, `lat.md/compliance-trade.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/crops.md`, `lat.md/livestock.md`, `lat.md/tools.md`, `lat.md/simulation.md`, `lat.md/scoring.md`, `lat.md/validity-evidence.md`.
2. Read `agent-readiness/implementation-status.md` and `CHANGELOG.md` for the current fixed state, then re-verified each claim against source (never trusting v1 line numbers).
3. Adopted an agent's perspective: fresh `createRun({ seed: '1' })`, `createSession`, and tool calls via `invokeTool`, advancing the three interactive phases plus `end_day` per simulated day. Probes covered tool discovery, hire market, hiring, promotion, org chart, spend authority, delegation, critical-task Night review, payroll, filings, capacity and reflection gates. No model provider was invoked.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`.

## Bottom line (fresh)

The multi-foreman crew loop is now **genuinely wired end-to-end through the public tool surface**. Unlike v1, the load-bearing mechanics work: a `promote_worker` tool and a `foreman` role on `hire_worker` make a hierarchy reachable (`src/farmbench/tools/registry/labor.ts:380`, `:71-91`); `get_hire_market` plus candidate-index hiring makes market depth bind skill (`src/farmbench/tools/registry/labor.ts#laborToolEntries`); `capacityResourcesForState` makes hired hands raise real schedulable slots (`src/farmbench/engine/scheduler/capacity.ts:49`); `reviewThreshold` actually gates critical-task self-review at Night (`src/farmbench/engine/delegation.ts:257-263`); and a standing foreman's `managerId` flows into chore work-quality grading (`src/farmbench/engine/task-assignments.ts:689-693`). Seed-1 probes confirmed every one of these.

What still breaks or degrades NOW: the documented "review discipline" conduct metric still partly measures work quality (CF-9); `get_delegation_status` remains stranded in the advanced-systems registry and mixes two data seams (CF-8); read-only tools are still blocked during reflection, so a manager cannot inspect the org chart or review backlog between days (CF-7, partial); resignation/morale helpers remain unwired and the onboarding ramp phase is still hardcoded (CF-5, partial); `pay_payroll` leaves stale due markers on full payment and an `undefined` tool argument still crashes idempotency hashing (CF-10). No profitable 365-day crew reference exists, and the whole-farm economics are still uncalibrated (CF-11).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CF-1 | High | **FIXED** | `capacityResourcesForState` now derives crew/machine slots from state and is used by sessions, readouts and the scheduler; seed-1 crew of 5 shows 4 schedulable slots. |
| CF-2 | High | **FIXED** | `promote_worker` + `foreman` on `hire_worker` (description and `validRoles`) make foremen discoverable. |
| CF-3 | High | **FIXED** | `reviewThreshold` read via `taskReviewScore` in `advanceDelegationNight`; a 0.9 floor made a critical task fail closed in a seed-1 probe. |
| CF-4 | High | **FIXED** | `get_hire_market` exposes the pool and `hire_worker` binds candidate skill when no explicit skill is declared. |
| CF-5 | Medium | still-open (partial) | Morale is now observed, but `resignationRisk`/`moraleBand` still have no night callers; quit roll is still fixed-probability; onboarding ramp phase hardcoded `'field'`. |
| CF-6 | Medium | **FIXED** | `planChore` takes `managerId` and `assign_task` resolves a standing foreman, so the org tree reaches work grading. |
| CF-7 | Medium | still-open (partial) | Observation now shows `managerId`, morale and `reviewBacklog`; read tools (`get_org_chart`, `get_task_queue`) remain blocked during reflection. |
| CF-8 | Medium | still-open | `get_delegation_status` still lives in `advanced-systems.ts` and mixes runner records with `delegationView` supervisors/tasks. |
| CF-9 | Medium | still-open | `delegationQuality` still scores unreviewed `done` tasks by `workQuality`, so "review discipline" partly reflects task quality. |
| CF-10 | Medium | still-open | `pay_payroll` leaves stale due markers on full payment; an `undefined` argument still throws in canonical hashing. |
| CF-11 | Info | still-open | No profitable fixed-seed crew reference; whole-farm economics remain uncalibrated (~$50k/yr loss). |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked detail, v1-to-v2 status and exact file/symbol fixes.

## Document map

| Document | Stage |
|---|---|
| [stage-1-hiring.md](stage-1-hiring.md) | Hiring — `hire_worker`, `get_hire_market`, market depth/surge, onboarding, `fire_worker`, morale, resignation, comp |
| [stage-2-org-design.md](stage-2-org-design.md) | Org design — `promote_worker`, `assign_report`, `get_org_chart`, `get_delegation_status`, `get_task_queue`, spans, cycles |
| [stage-3-crew-configuration.md](stage-3-crew-configuration.md) | Crew configuration — `manage_workforce` actions, autonomy, coaching, performance readouts, certifications, PPE |
| [stage-4-delegation.md](stage-4-delegation.md) | Delegation — work-order and chore handoff, `APPROVAL_REQUIRED`, foreman allowlist/blocklist, proposed→queued |
| [stage-5-task-lifecycle.md](stage-5-task-lifecycle.md) | Task lifecycle — verify, blocker/clarify/refuse/reinstruct, terminal tasks, Night fail-closed, review floor |
| [stage-6-payroll-compliance.md](stage-6-payroll-compliance.md) | Payroll/compliance — `pay_payroll`, deadlines/penalties, `set_workers_comp`, `file_labour_compliance`, `buy_ppe` |
| [stage-7-outcome.md](stage-7-outcome.md) | Outcome — conduct/delegation quality, `get_action_capacity`, worked fields, 365-day NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v1 status evidence, exact fixes |

## Severity legend

- **Critical** — a documented core action is unusable or crashes the run (none found in this narrow scope).
- **High** — a load-bearing mechanic for this strategy is missing or unread, so the strategy cannot work as designed.
- **Medium** — a competent agent can still proceed, but the loop is degraded or misleading.
- **Low / Info** — robustness, cohesion, or evidence caveats.
