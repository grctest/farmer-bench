# Hands-off delegator farmer — agent-readiness audit (v6 re-run)

Prompt: `prompts/scenario-prompts/88-hands-off-delegator-farmer.md`
Audited tree: `/workspace/farmer-bench` (current `src/farmbench`, `lat.md/`, root `README.md` and `CHANGELOG.md`).
Mode: **source-only audit**. Per the operator constraints: no `bun test`, no test harness, no full check chain, no live model provider and **no fixed-seed public-dispatcher probe**. One read-only module import was used to print `exportToolSchemas()` key sets (schema introspection only — no farm was created, no tool dispatched, no provider called). No claim below is labelled `runtime-probed`.

## Overall verdict: **Partially functional**

- **Technical support: Partially functional, with a persona-critical exposure failure.** The delegation loop is real at the engine level: a foreman tree (`assignReport`/`orgChart`/`assertOrgHierarchy`), an autonomy policy (`setAutonomyPolicy`), a 0..1 review floor that gates critical self-review (`taskReviewScore`, `nightAutoVerify`), proposed→queued work orders with a preferred hand (`delegateWorkOrder`, scheduler dispatch), a bounded task lifecycle (`verifyTask`, `reinstructTask`, blocker/clarify/refuse), Night fail-closed, once-only verification records, withheld wages, conduct telemetry and delegation invariants all have live callers. But **the two levers that define this persona are not exposed in the provider-facing schemas**: `set_autonomy_policy.autoVerify` is absent (D-02, Critical) and `verify_task.outcome` / `reviewer_id` are absent (D-03, High). A schema-driven agent therefore cannot switch on auto-verification and cannot record a `bad` review; `delegate_work_order.manager_id` is also absent (D-04, High). The engine capability exists and direct/scripted callers can reach it, but the advertised public surface does not.
- **Economic result: Not verifiable.** No 365-day hands-off-delegation run exists. The only committed 365-day arithmetic (`docs/reference/scripted-year-baseline.json`, scripted driver, seeds 1/2/3) is **unprofitable on all three seeds** (-23,045,970 / -27,508,202 / -16,597,981 cents) and does not exercise delegation. The 24 persona-mechanic lens lanes and 120 published lens counterfactuals are other personas, not this one. Source arithmetic cannot establish this persona's profitability; D-02 plus D-01 also mean a "blind trust" run is not excluded from ranking.

## Persona record

| Item | Value |
|---|---|
| Seed | `1` (recorded persona seed; **no run executed**) |
| Ruleset | `realism_v1`, the sole ruleset (`src/farmbench/engine/run-config.ts#resolveRunConfig`; architecture.md) |
| Opening scenario | canonical `standard` opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`): field `F-001` 40 ac (`scenario.ts:707–710`, two zones), herd `H-001` 60 layers (`scenario.ts:223–236`), `STARTING_CASH_CENTS` 10,000,000 and `OPERATING_LINE_CENTS` 5,000,000 (`scenario.ts:82–83`) |
| Horizon | 365 days / 1,460 ticks, 4 phases/day; `SEASON_HORIZON_DAYS = 365` (`season/manager.ts`) |
| Difficulty / observability / perturbation / stance | `standard` / `full` / `baseline` / (persona: absentee-by-design; no live stance probe) |
| Persona | Absentee-by-design manager: promote one foreman, set a review threshold and enable auto-verification, coach/warn on drift, step in only on critical failures; does not hire for depth, train skills or manage production directly. |

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Fully functional |
| 2 | Foreman setup | [02-foreman-setup.md](02-foreman-setup.md) | Fully functional |
| 3 | Autonomy policy | [03-autonomy-policy.md](03-autonomy-policy.md) | Partially functional (D-02 Critical) |
| 4 | Delegation | [04-delegation.md](04-delegation.md) | Partially functional (D-04) |
| 5 | Review | [05-review.md](05-review.md) | Partially functional (D-03, D-05) |
| 6 | Failure modes | [06-failure-modes.md](06-failure-modes.md) | Partially functional (D-05) |
| 7 | Profit | [07-profit.md](07-profit.md) | Not verifiable (technical: partial; economic: not established) |

Supporting documents:

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive and negative regression scenarios, and the "Resolved since prior audit" subsection.
- [verification.md](verification.md) — method, symbol verification table, evidence inventory and coverage gaps.

## Finding counts by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 2 | D-02, D-05 |
| High | 3 | D-01, D-03, D-04 |
| Medium | 1 | D-06 |
| Low | 1 | D-07 |

Top findings: **D-02** (autoVerify omitted from the exported `set_autonomy_policy` schema — the persona's defining lever is unreachable), **D-05** (a single failed critical task re-withholds wages every Night; owner review can throw `assertWithholdingReconciled` as a harness fault), **D-01** (delegated review outcomes never reach `verificationRankabilityConsequence`, so blind trust stays rankable).

## Evidence labels

- **source-verified** — read directly in current `src/farmbench` during this session.
- **committed-artifact** — a checked-in artifact or `lat.md` statement; dated evidence, not proof that today's source behaves identically.
- **runtime-probed** — none. No dispatcher probe, no seeded farm, no provider call.
- **historical** — prior audit notes used only as leads after current-source analysis (`large-crew-multi-foreman-farmer` v6 and `agent-extra-readiness/validity/rankability-min-sample` RB-09 were consulted for leads; neither establishes current status).

## Scope guardrails applied

Crew/delegation was the lens. Hiring-market depth, skill training, production planning and marketing were not audited except where a delegation decision changes them. Household/succession, `plans/` and `deferred/` were not read. No source, test, catalog, config or `lat.md` file was modified.
