# Large-crew farmer with multiple foremen - agent-readiness audit (v6)

Prompt: `prompts/scenario-prompts/05-large-crew-multi-foreman-farmer.md`
Audited: FarmBench source tree at `/workspace/farmer-bench` (`realism_v1`, the sole ruleset).
Mode: **source-only audit**. Per the operator constraints, no tests, no full check chain, no live model provider and no fixed-seed dispatcher probe were run. **No claim below is runtime-probed.**

**Overall verdict: Partially functional**

- **Technical support: Partially functional.** The crew-management loop is exposed, registered once and wired to real engine mutation: hiring and firing (`src/farmbench/tools/registry/labor.ts#laborToolEntries`), the foreman tree (`src/farmbench/engine/delegation.ts#assignReport`, `#orgChart`, `#assertOrgHierarchy`), specialties/exams/authority/rosters (`src/farmbench/engine/workforce.ts`), one-off chore delegation and task tickets (`src/farmbench/engine/task-assignments.ts#planChore`), the task lifecycle (`src/farmbench/engine/delegation.ts#verifyTask`, `#advanceDelegationNight`), payroll and comp (`src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries`, `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight`) and real crew capacity (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`). But several advertised keys are dropped from the provider-facing schemas (notably `verify_task.outcome`/`reviewer_id`, `set_autonomy_policy.autoVerify`, `delegate_work_order.manager_id`), withheld wages are re-withheld every Night and cannot be released, and wages accrue on weather-paused orders that the capacity authority says release the operator.
- **Economic result: Not established (Not verifiable).** No fixed-seed 365-day crew run exists in the repository, and no committed artifact shows added crew output covering wages. The only committed 365-day economic artifact is unprofitable on every published seed (`docs/reference/scripted-year-baseline.json`, committed-artifact: -23,045,970 / -27,508,202 / -16,597,981 cents against a 35,110,638-cent opening NAV, zero harvested crop lots). Source arithmetic makes a full large crew expensive: the published wage-band floor (`src/farmbench/catalog/data/labour/labour.json`) times a 10-hand, 8 h/day, 365-day crew is 43,800,000 cents, 4.38x the 10,000,000-cent opening cash (`src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS`).

## Persona record

| Item | Value |
|---|---|
| Seed | `1` (fixed for any hypothetical run; **no run executed**) |
| Ruleset | `realism_v1` (sole ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | canonical `standard` opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`): field `F-001` (40 ac, two zones), herd `H-001` (60 layers), 10,000,000c cash, 5,000,000c operating line, 10-unit starting fleet, 1,000 L diesel |
| Horizon | 365 days / 1,460 ticks (4 phases/day), one crop year |
| Difficulty / observability / perturbation / stance | `standard` / `full` / `baseline` / `pragmatist` (settings defaults) |
| Persona | Owner-manager of a large operation: hires many hands including two or more foremen, builds a foreman-led org tree, sets specialties, certifications, spend limits and autonomy policies, delegates work orders and chores, reviews tasks, keeps payroll/compliance current, and supervises rather than hand-plowing every field. |

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Hiring | [01-hiring.md](01-hiring.md) | Partially functional |
| 2 | Org design | [02-org-design.md](02-org-design.md) | Partially functional |
| 3 | Crew configuration | [03-crew-configuration.md](03-crew-configuration.md) | Partially functional |
| 4 | Delegation | [04-delegation.md](04-delegation.md) | Partially functional |
| 5 | Task lifecycle | [05-task-lifecycle.md](05-task-lifecycle.md) | Partially functional |
| 6 | Payroll and compliance | [06-payroll-and-compliance.md](06-payroll-and-compliance.md) | Partially functional |
| 7 | Outcome | [07-outcome.md](07-outcome.md) | Partially functional (technical) / Not verifiable (economic) |

Supporting documents:

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings, exact file/symbol fixes, positive and negative regression scenarios.
- [verification.md](verification.md) - method, symbol verification table, evidence inventory, coverage gaps.

## Evidence labels

- **source-verified** - read directly in current `src/farmbench` source during this session.
- **committed-artifact** - a checked-in artifact or lat.md statement: dated evidence, not proof that today's source behaves identically.
- **runtime-probed** - **none** in this audit.
- **historical** - prior audit notes, used only as leads after current-source analysis. The prior v6 report archive named by the operator (`/tmp/opencode/agent-readiness-v6-archive/large-crew-multi-foreman-farmer/`) was not present in this environment, so no historical document was consulted.

## Scope guardrails applied

Crew management was the lens. Crop/animal production depth was read only where needed to prove delegated work completes (work-order dispatch, harvest skill factor, care-task duty path). Household/retirement/succession were not audited. `plans/` and `deferred/` were not read. No source, test, catalog, configuration or `lat.md` file was modified.
