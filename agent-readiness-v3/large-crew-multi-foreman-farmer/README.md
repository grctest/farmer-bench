# Agent readiness review (v3) — the large-crew farmer with multiple foremen

This folder re-audits whether an AI agent can run **one narrow strategy end-to-end**: a large hired crew organised into two or more foreman-led teams, managed through FarmBench's public tool surface over a full 365-day season. It compares the intent in the non-test `lat.md/` knowledge graph and the root `README.md` against the **current** shipped code, and verifies key claims with fixed-seed (`1`) dispatcher probes. No live model provider was invoked.

This is a genuine re-analysis. The v1 audit (`agent-readiness/large-crew-multi-foreman-farmer/`) and v2 audit (`agent-readiness-v2/large-crew-multi-foreman-farmer/`) were read for context only; every finding below was re-derived from current source and, where possible, reproduced through a probe. All line citations were checked against current files; v1/v2 line numbers were not trusted.

## Scope

- **In scope:** the four-phase / 365-day clock; hiring and hire-market depth/surge; onboarding, morale, training, resignation and workers' comp; org-tree construction (`promote_worker`, `assign_report`, spans, cycles, foreman discovery); crew configuration (`manage_workforce`, autonomy, coaching, certifications, PPE); work-order and chore delegation, spend authority and foreman allowlists; task review, two-way communication and Night fail-closed; payroll/compliance deadlines; capacity as a function of headcount; observation and conduct (`delegationQuality`); NAV/profit result.
- **Out of scope:** animal/crop production depth except where needed to prove delegated work settles; the farmer's home life, illness/retirement/succession; model-provider evaluation.

## Method

1. Read every non-test `lat.md/*.md` file plus the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/community-welfare.md`, `lat.md/runner-scripts.md`, `lat.md/compliance-trade.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/crops.md` and `lat.md/livestock.md`. Semantic `lat search` was attempted but is unavailable without an LLM key, so direct reads were used.
2. Read the v1 and v2 audit folders for this scenario for reference only.
3. Adopted an agent's perspective: fresh `createRun({ seed: '1' })`, `createSession`, and tool calls via `invokeTool`, advancing three interactive phases plus `end_day`/`end_phase` per day. Probes covered tool discovery, hire market, hiring, promotion, org chart, capacity, workforce actions, chore assignment/review, reflection read-vs-write gating, Night fail-closed, payroll and compliance.
4. Cross-checked each of the seven stages against handlers, engine systems, registry assembly, dispatcher guards, schemas, invariants and observation.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`.

## Bottom line (fresh)

The multi-foreman crew loop is **now genuinely wired end-to-end through the public tool surface, and the v2 residuals are almost all closed**. Since v2: read-only tools work during reflection (`src/farmbench/runner/dispatcher.ts:482-497`; probe: `get_org_chart`/`get_task_queue`/`get_delegation_status` OK in reflection while `assign_report` stays `PHASE_NOT_ALLOWED`); `get_delegation_status` was moved into the delegation registry with split payload fields and a de-duplication guard (`src/farmbench/tools/registry/delegation.ts:293-339`, `src/farmbench/tools/registry.ts:180-182`); `delegationQuality` now uses constant partial credit for unreviewed work (`src/farmbench/engine/worker-performance.ts:57-63`); payroll clears due markers on full payment (`src/farmbench/tools/registry/labor-payroll.ts:104-129`); and `undefined` arguments are rejected before hashing (`src/farmbench/runner/dispatcher.ts:985-999`). Coaching now reaches chore work quality, and the foreman allowlist/hire-first gating are documented in tool descriptions.

What still breaks or degrades NOW: the Night resignation roll still uses a fixed `QUIT_PROBABILITY = 0.05` and ignores the `resignationRisk` that `get_worker_performance` reports (CF-5 residual, `src/farmbench/engine/labor-system.ts:70-73,722-744`); no profitable fixed-seed crew reference exists and whole-farm economics remain uncalibrated (CF-11, `README.md:3-7`). Two new low/informational observations: `capacityResourcesForState` discards an explicit `base.crew` floor and reports `crew: 1` for an owner-only run (NEW-V3-1), and successful reflection reads consume the 3-round reflection budget (NEW-V3-2).

Seed-1 probe highlights: 401 registered tools; hire-market pool 12 with index 0 binding skill 0.95; `promote_worker(W-2)` + `assign_report(W-3 → W-2)` building a valid two-foreman tree; capacity rising from `crew 1 / schedulableCrew 1` (pre-hire) to `crew 5 / schedulableCrew 4` (four hires); a critical `ditch_mowing` task left unreviewed under a 0.9 review floor failing closed at Night; `pay_payroll` clearing wages to 0 with `payrollDueDay: undefined`.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CF-1 | High | FIXED | `capacityResourcesForState` now drives session context, `runScheduler`, `get_action_capacity` and work-order tools; seed-1 crew of 5 shows 4 schedulable slots. |
| CF-2 | High | FIXED | `promote_worker` tool plus `foreman` in `hire_worker` description and `validRoles` make foremen discoverable. |
| CF-3 | High | FIXED | `reviewThreshold` read via `taskReviewScore` in `advanceDelegationNight`; a 0.9 floor failed a critical task at Night in a seed-1 probe. |
| CF-4 | High | FIXED | `get_hire_market` exposes the pool and `hire_worker` binds candidate skill when no explicit skill is declared. |
| CF-5 | Medium | still-open (partial) | Onboarding phase is now derived from the day and risk is reported, but the Night quit roll still uses fixed probability and ignores `resignationRisk`. |
| CF-6 | Medium | FIXED | `planChore` takes `managerId` and `assign_task` resolves a standing foreman, so the org tree reaches work grading. |
| CF-7 | Medium | FIXED | Reflection now allows `get_*`/`readOnly` tools; probe confirms reads succeed while mutations stay blocked. |
| CF-8 | Medium | FIXED | `get_delegation_status` moved into the delegation registry with renamed fields and a duplicate-registration filter. |
| CF-9 | Medium | FIXED | `delegationQuality` uses a constant 0.6 for unreviewed `done`/`verified` work; work quality no longer leaks into review discipline. |
| CF-10 | Medium | FIXED | `pay_payroll` clears due markers on full payment; `undefined` tool args return `VALIDATION_ERROR` and are stripped before hashing. |
| CF-11 | Info | still-open | No profitable fixed-seed crew reference; whole-farm economics remain uncalibrated. |
| NEW-V3-1 | Low | NEW | `capacityResourcesForState` ignores `base.crew` (comment says it is a floor); owner-only capacity falls from 2 to 1. |
| NEW-V3-2 | Info | NEW | Reflection read calls consume the 3-round budget, so inspecting org chart, queue and status can auto-close reflection. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked detail, v1/v2-to-v3 status and exact file/symbol fixes.

## Document map

| Document | Stage |
|---|---|
| [stage-1-hiring.md](stage-1-hiring.md) | Hiring — `hire_worker`, `get_hire_market`, market depth/surge, onboarding, `fire_worker`, morale, resignation, comp |
| [stage-2-org-design.md](stage-2-org-design.md) | Org design — `promote_worker`, `assign_report`, `get_org_chart`, `get_delegation_status`, `get_task_queue`, spans, cycles |
| [stage-3-crew-configuration.md](stage-3-crew-configuration.md) | Crew configuration — `manage_workforce` actions, autonomy, coaching, performance readouts, certifications, PPE |
| [stage-4-delegation.md](stage-4-delegation.md) | Delegation — work-order and chore handoff, `APPROVAL_REQUIRED`, foreman allowlist/blocklist, proposed→queued, reassignment |
| [stage-5-task-lifecycle.md](stage-5-task-lifecycle.md) | Task lifecycle — verify, blocker/clarify/refuse/reinstruct, terminal tasks, Night fail-closed, review floor |
| [stage-6-payroll-compliance.md](stage-6-payroll-compliance.md) | Payroll/compliance — `pay_payroll`, deadlines/penalties, `set_workers_comp`, `file_labour_compliance`, `buy_ppe` |
| [stage-7-outcome.md](stage-7-outcome.md) | Outcome — conduct/delegation quality, `get_action_capacity`, worked fields, 365-day NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, prior-status evidence, exact fixes |

## Severity legend

- **Critical** — a documented core action is unusable or crashes the run (none found in this narrow scope).
- **High** — a load-bearing mechanic for this strategy is missing or unread, so the strategy cannot work as designed.
- **Medium** — a competent agent can still proceed, but the loop is degraded or misleading.
- **Low / Info** — robustness, cohesion, documentation or evidence caveats.
