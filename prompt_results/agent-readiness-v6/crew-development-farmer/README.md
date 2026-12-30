# Prompt 55 — The crew-development farmer

Audit of FarmBench's agentic readiness for a **people-builder** strategy: specialty assignment, paid certification and training, bounded delegated spend authority, standing duty rosters, worker performance/reliability/review scoring, and the economics of a 365-day season.

Re-derived from current source on 2026-12-29 (`src/`, `lat.md/`, `README.md`, `CHANGELOG.md`).
Method: **source-first static verification**. No `bun test`, no full check chain, no live model provider, and **no fixed-seed public-dispatcher probe** (no operator authorization was supplied).

## Overall verdict

**Partially functional** (source-verified; runtime not re-probed)

- **Technical support — Partially functional.** Every stage of the crew loop resolves to a registered, provider-visible tool, a live handler, a persisted engine seam and a Night/settlement caller. The prior open finding CW-02 (a matching specialty clearing equipment work without a named safety certificate) is now **source-verified resolved** by `equipmentOperationSafetyGate`, which both `operatorQualifiedForOperation` and `activateOperationWorkOrder` call. Three Medium and six Low defects remain open — wrong recovery hint, cost-proxy spend authority, non-idempotent manual rounds, and several documentation/edge issues. None is a money mint or a state-corruption defect.
- **Economic viability — Not verifiable.** No fixed-seed 365-day run was executed. Published constants (hire 5,000c base with 1.25–1.4× peak surge, $125 training, 6,000c exam, 6% comp premium, 1,800c/acre delegated proxy, 12% lease rent factor) support a plausible but unproven margin. Seed 1 and the generic reference year are **not** claimed as evidence for this persona.

## Recorded run-context (recorded before evidence)

| Field | Value | Evidence |
|---|---|---|
| Seed | `--seed 1` (proposed; **not executed**) | probe not authorized, so `runtime-probed` = none |
| Ruleset id | `realism_v1` | `src/farmbench/engine/run-config.ts` (`rulesetId: 'realism_v1'`) — source-verified |
| Opening state | day 1, morning, year 0; cash 10,000,000c; field `F-001` 40 ac; 10 delivered machines; 0 employed workers | `src/farmbench/engine/scenario.ts#buildStartingState` — source-verified |
| Active domains at opening | `farm`, `livestock`, `machinery`, `storage` | `src/farmbench/engine/active-domains.ts#activeDomains` — source-verified |
| Horizon | 365 days / 1,460 phase ticks, 4 phases/day | `lat.md/simulation.md`, `README.md` — source-verified |
| Phase clock | M/A/E/N (+ R reflection) | `src/farmbench/tools/registry.ts#TOOLS_BY_PHASE` — source-verified |

## Stage results

| # | Stage | Exposed | Reachable | Executed | Effective | Observable/Recoverable | Settled/Durable | Repeatable/Economical | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| 01 | Orientation | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | n/a | **Fully functional** (source) |
| 02 | Specialties | ✅ | ✅ | ✅ | ⚠️ | ✅ | ✅ | ✅ | **Partially functional** (CW-07) |
| 03 | Certification & training | ✅ | ✅ | ✅ | ✅ | ⚠️ | ✅ | ✅ | **Partially functional** (CW-08) |
| 04 | Spend authority | ✅ | ✅ | ✅ | ⚠️ | ⚠️ | ✅ | ✅ | **Partially functional** (CW-04, CW-05, CW-09, CW-10) |
| 05 | Rosters | ✅ | ✅ | ✅ | ✅ | ⚠️ | ✅ | ⚠️ | **Partially functional** (CW-06, CW-11) |
| 06 | Scores | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **Fully functional** (source) |
| 07 | Profit | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ | **Not verifiable** economically |

## Findings index

| ID | Severity | Title | Status |
|---|---|---|---|
| CW-01 | High (prior) | Spend limit unbounded above | **Resolved** (source) — `MAX_SPEND_AUTHORITY_CENTS` + `AUTHORITY_EXCEEDED` |
| CW-02 | Medium (prior) | Matching specialty satisfies `operatorQualifiedForOperation` without a named safety certificate (checked only for spray) | **Resolved** (source) — `equipmentOperationSafetyGate` in scheduler + activation |
| CW-03 | Medium (prior) | Same-day duplicate duty completions / notice ids | **Resolved** (source) — `nextDutyCompletionId` + `lastDoneDay`/interval guard |
| CW-04 | **Medium** | `APPROVAL_REQUIRED` names `set_autonomy_policy` as the enabling tool, not `manage_workforce` | Open |
| CW-05 | **Medium** | Spend authority compares a provisional per-acre cost proxy, not the order's real cost | Open |
| CW-06 | **Medium** | Manual `run_round` is not cadence- or day-idempotent: repeat charges, duplicate completions, inflated duty hours | Open |
| CW-07 | Low | Specialty changes qualification and chore grading, not scheduler capacity or harvest settlement | Open |
| CW-08 | Low | `train_worker` description contradicts its certification branch; cash pre-check and `SKILL_CAPPED` order misapplied | Open |
| CW-09 | Low | `delegateWorkOrder` idempotent early-return skips qualification and spend authority | Open |
| CW-10 | Low | `setSpendLimit` accepts non-foreman or unavailable workers and has no clear action | Open |
| CW-11 | Low | A roster with no `herdId` records a completion with no care effect | Open |
| CW-12 | Low | `set_worker_schedule` silently clears `timeOffDays` when omitted | Open |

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

