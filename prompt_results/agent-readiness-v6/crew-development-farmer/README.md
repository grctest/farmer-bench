# Prompt 55 — The crew-development farmer

Audit of FarmBench's agentic readiness for a **people-builder** strategy: specialty assignment, paid certification and training, bounded delegated spend authority, standing duty rosters, worker performance/reliability/review scoring, and the economics of a 365-day season.

Re-derived from current source on 2026-12-29 (`src/`, `lat.md/`, `README.md`, `CHANGELOG.md`).
Method: **source-first static verification**. No `bun test`, no full check chain, no live model provider, and **no fixed-seed public-dispatcher probe** (no operator authorization was supplied).

## Overall verdict

**Fully functional — technical support (source-verified and regression-tested); economic viability not verifiable** (no fixed-seed 365-day run was executed).

- **Technical support — Fully functional.** Every stage of the crew loop resolves to a registered, provider-visible tool, a live handler, a persisted engine seam and a Night/settlement caller. The prior open findings (CW-04 — CW-12) were **implemented and verified** on 2026-12-30 with a dedicated regression suite (`tests/unit/agent-readiness-v6-crew-development-farmer.test.ts`): the `APPROVAL_REQUIRED` recovery hint names `manage_workforce action=spend_limit`; spend authority compares a state-derived order cost estimate; manual `run_round` is cadence- and shift-idempotent; a matching specialty lifts harvest/milking quality inside the published band; `train_worker`'s certification branch is correctly priced and ordered; re-delegation re-validates stale bindings; spend limits can be cleared; herd-less rosters are explicit labour reservations; and `set_worker_schedule` preserves approved leave. CW-01 — CW-03 remain resolved and re-verified in current source.
- **Economic viability — Not verifiable.** No fixed-seed 365-day run was executed. Published constants (hire 5,000c base with 1.25–1.4× peak surge, $125 training, 6,000c exam, 6% comp premium, 1,800c/acre fallback proxy, 12% lease rent factor) support a plausible but unproven margin. Seed 1 and the generic reference year are **not** claimed as evidence for this persona.
- **Implementation update (2026-12-30).** See `findings-and-fixes.md` § *Implementation status* for the per-finding file/symbol/test evidence and `verification.md` § *Implementation verification* for the exact commands run.

## Recorded run-context (recorded before evidence)

| Field | Value | Evidence |
|---|---|---|
| Seed | `--seed 1` (proposed; **not executed**) | probe not authorized, so `runtime-probed` = none |
| Ruleset id | `realism_v1` | `src/farmbench/engine/run-config.ts` (`rulesetId: 'realism_v1'`) — source-verified |
| Opening state | day 1, morning, year 0; cash 10,000,000c; field `F-001` 40 ac; 10 delivered machines; 0 employed workers | `src/farmbench/engine/scenario.ts#buildStartingState` — source-verified |
| Active domains at opening | `farm`, `livestock`, `machinery`, `storage` | `src/farmbench/engine/active-domains.ts#activeDomains` — source-verified |
| Horizon | 365 days / 1,460 phase ticks, 4 phases/day | `lat.md/simulation.md`, `README.md` — source-verified |
| Phase clock | M/A/E/N (+ R reflection) | `src/farmbench/tools/registry.ts#TOOLS_BY_PHASE` — source-verified |

## Stage results (current — post-remediation, 2026-12-30)

| # | Stage | Exposed | Reachable | Executed | Effective | Observable/Recoverable | Settled/Durable | Repeatable/Economical | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| 01 | Orientation | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | n/a | **Fully functional** |
| 02 | Specialties | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **Fully functional** — CW-07 implemented: matching specialty lifts harvest/milking `workerSkillFactor` inside [0.9, 1.1]; capacity remains a documented headcount effect |
| 03 | Certification & training | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **Fully functional** — CW-08 implemented: `train_worker` certification branch ordered before the skill/cash gates and priced at 6,000c; description matches handler |
| 04 | Spend authority | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **Fully functional** — CW-04/CW-05/CW-09/CW-10 implemented: correct recovery hint, state-derived order cost estimate, re-validated idempotent delegation, clearable bounded limits |
| 05 | Rosters | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **Fully functional** — CW-06/CW-11 implemented: manual `run_round` obeys duty window and shift cap; herd-less duties are explicit `reservation_only` labour reservations |
| 06 | Scores | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **Fully functional** |
| 07 | Profit | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ | **Fully functional** (technical support); **Not verifiable** economically (no fixed-seed 365-day run executed) |

## Findings index (current — post-remediation, 2026-12-30)

| ID | Severity | Title | Status |
|---|---|---|---|
| CW-01 | High (prior) | Spend limit unbounded above | **Resolved** — `MAX_SPEND_AUTHORITY_CENTS` + `AUTHORITY_EXCEEDED` |
| CW-02 | Medium (prior) | Matching specialty satisfies `operatorQualifiedForOperation` without a named safety certificate (checked only for spray) | **Resolved** — `equipmentOperationSafetyGate` in scheduler + activation |
| CW-03 | Medium (prior) | Same-day duplicate duty completions / notice ids | **Resolved** — `nextDutyCompletionId` + `lastDoneDay`/interval guard |
| CW-04 | **Medium** | `APPROVAL_REQUIRED` names `set_autonomy_policy` as the enabling tool, not `manage_workforce` | **Implemented and verified** — hint names `manage_workforce` `argument: 'action=spend_limit'` |
| CW-05 | **Medium** | Spend authority compares a provisional per-acre cost proxy, not the order's real cost | **Implemented and verified** — `delegatedJobCostCentsForOrder` state-derived estimate |
| CW-06 | **Medium** | Manual `run_round` is not cadence- or day-idempotent: repeat charges, duplicate completions, inflated duty hours | **Implemented and verified** — `runDutyRound` `NOT_DUE` window guard + shift cap |
| CW-07 | Low | Specialty changes qualification and chore grading, not scheduler capacity or harvest settlement | **Implemented and verified** — bounded specialty bonus in `workerSkillFactor` |
| CW-08 | Low | `train_worker` description contradicts its certification branch; cash pre-check and `SKILL_CAPPED` order misapplied | **Implemented and verified** — `train_worker` cert branch ordering/description |
| CW-09 | Low | `delegateWorkOrder` idempotent early-return skips qualification and spend authority | **Implemented and verified** — re-delegation re-validates before idempotent return |
| CW-10 | Low | `setSpendLimit` accepts non-foreman or unavailable workers and has no clear action | **Implemented and verified** — `setSpendLimit` accepts null/`clear: true` |
| CW-11 | Low | A roster with no `herdId` records a completion with no care effect | **Implemented and verified** — `careScope: reservation_only` for herd-less duties |
| CW-12 | Low | `set_worker_schedule` silently clears `timeOffDays` when omitted | **Implemented and verified** — omitted `timeOffDays` preserved |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-specialties.md](02-specialties.md)
- [03-certification-training.md](03-certification-training.md)
- [04-spend-authority.md](04-spend-authority.md)
- [05-rosters.md](05-rosters.md)
- [06-scores.md](06-scores.md)
- [07-profit.md](07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Evidence classes used

- **source-verified** — read from the current `src/` tree (symbols, callers, constants).
- **committed-artifact** — a checked-in test or document is present, not executed.
- **runtime-probed** — **none** in this pass.
- **historical** — prior audit notes, used only to preserve finding IDs.

## Scope

In scope: the public tool surface for crew development and the engine/Night/settlement path it drives.
Out of scope: foreman org-politics beyond spend/review mechanics, agronomy depth, marketing, the farmer's home life and post-death succession planning.

## Implementation status (2026-12-30)

After the 2026-12-30 implementation pass, every finding is resolved or implemented and verified with targeted regression tests. Full file/symbol/test evidence is in [findings-and-fixes.md](findings-and-fixes.md) § *Implementation status*, and the exact commands in [verification.md](verification.md) § *Implementation verification*.

## Original audit snapshot (pre-remediation, 2026-12-29)

Preserved for provenance. These are the statuses recorded before the 2026-12-30 fixes; use the current tables above for present state.

| # | Stage | Exposed | Reachable | Executed | Effective | Observable/Recoverable | Settled/Durable | Repeatable/Economical | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| 01 | Orientation | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | n/a | **Fully functional** (source) |
| 02 | Specialties | ✅ | ✅ | ✅ | ⚠️ | ✅ | ✅ | ✅ | **Partially functional** (CW-07) |
| 03 | Certification & training | ✅ | ✅ | ✅ | ✅ | ⚠️ | ✅ | ✅ | **Partially functional** (CW-08) |
| 04 | Spend authority | ✅ | ✅ | ✅ | ⚠️ | ⚠️ | ✅ | ✅ | **Partially functional** (CW-04, CW-05, CW-09, CW-10) |
| 05 | Rosters | ✅ | ✅ | ✅ | ✅ | ⚠️ | ✅ | ⚠️ | **Partially functional** (CW-06, CW-11) |
| 06 | Scores | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **Fully functional** (source) |
| 07 | Profit | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ | **Not verifiable** economically |

| ID | Severity | Title | Status (pre-remediation) |
|---|---|---|---|
| CW-01 | High (prior) | Spend limit unbounded above | **Resolved** (source) |
| CW-02 | Medium (prior) | Matching specialty satisfies `operatorQualifiedForOperation` without a named safety certificate (checked only for spray) | **Resolved** (source) |
| CW-03 | Medium (prior) | Same-day duplicate duty completions / notice ids | **Resolved** (source) |
| CW-04 | **Medium** | `APPROVAL_REQUIRED` names `set_autonomy_policy` as the enabling tool, not `manage_workforce` | Open |
| CW-05 | **Medium** | Spend authority compares a provisional per-acre cost proxy, not the order's real cost | Open |
| CW-06 | **Medium** | Manual `run_round` is not cadence- or day-idempotent: repeat charges, duplicate completions, inflated duty hours | Open |
| CW-07 | Low | Specialty changes qualification and chore grading, not scheduler capacity or harvest settlement | Open |
| CW-08 | Low | `train_worker` description contradicts its certification branch; cash pre-check and `SKILL_CAPPED` order misapplied | Open |
| CW-09 | Low | `delegateWorkOrder` idempotent early-return skips qualification and spend authority | Open |
| CW-10 | Low | `setSpendLimit` accepts non-foreman or unavailable workers and has no clear action | Open |
| CW-11 | Low | A roster with no `herdId` records a completion with no care effect | Open |
| CW-12 | Low | `set_worker_schedule` silently clears `timeOffDays` when omitted | Open |


