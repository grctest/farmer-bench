# Livestock-worker entity audit (`livestock` role)

Source-verified re-audit of the CURRENT codebase. Scope: the one `livestock` worker/stakeholder — role string `livestock`, wage band 1600–2800¢/hr, `milker`/`stockperson` specialties at minSkill 0.5, the 11 standing duties (feed, water, bedding, clean, vaccinate, deworm, foot_trim, shear, inspect, dispose, vet), duty status present/late/no_show, the 7-day bedding welfare window, and the `night_check`/`lambing_watch` `night_work` exposure. No runtime probe was run.

## Evidence basis

- **Seed / ruleset / opening / horizon:** source-resolved run config is `rulesetId = 'realism_v1'` with livestock detail `individual` (`src/farmbench/engine/run-config.ts#resolveLivestockDetail`, `#resolveRunConfig` line 233), difficulty default `standard` (a difficulty tier, not the ruleset), canonical opening `standard` with no `state.labour` hands (`lat.md/state-model.md`; `engine/scenario.ts` has no `labour` seed), horizon 365 days / 4 phases / 1,460 ticks (`src/farmbench/core/calendar.ts`, `src/farmbench/engine/clock.ts#PHASE_WINDOWS`). The prior folder's seed `farmbench-audit-livestock-01` is a **historical lead only**; no fixed-seed dispatcher probe was authorized or run.
- **Evidence classes used:** all current findings are **source-verified** (current file/symbol reads). Prior report content is **historical**. No **runtime-probed** claim is made. Committed artifacts / docs are treated as dated evidence, not proof of today's behavior.
- **Not run (operator constraint):** `bun test`, full check chain, CI, live model/provider, fixed-seed dispatcher probe. No source, test, catalog, config or `lat.md/` file was modified.

## Overall verdict

- **Overall entity verdict: Partially functional.**
- **Technical support: Partially functional.** Every named public tool, registry entry, handler, seam, Night caller and invariant exists and is wired; the loop is reachable from a hired hand. One material settlement gap (LW-01) and three medium agent-friction defects keep it short of fully functional.
- **Economic result: Not verifiable.** Wage-band arithmetic, night premium, payroll penalty, comp premium and care-task costs are all source-derived; herd-health/welfare value is settled by the nightly livestock tick. No authorized fixed-seed 365-day run was performed, so entity profitability is **not** inferred from the scripted reference or one seed.

## Stage results (section-3 gates, one document each)

| # | Gate document | Gate verdict | Findings carried |
|---|---|---|---|
| 1 | [01-exposed.md](01-exposed.md) | Pass | LW-16 (Low, symbol drift) |
| 2 | [02-reachable.md](02-reachable.md) | Pass | LW-14 (route to review is incomplete) |
| 3 | [03-executed.md](03-executed.md) | Partial | LW-01 (High), LW-13 (Medium) |
| 4 | [04-effective.md](04-effective.md) | Partial | LW-01, LW-15 (Low) |
| 5 | [05-observable-recoverable.md](05-observable-recoverable.md) | Partial | LW-17 (Medium), LW-14 |
| 6 | [06-settled-durable.md](06-settled-durable.md) | Partial | LW-01 |
| 7 | [07-repeatable-economical.md](07-repeatable-economical.md) | Not verifiable (runtime) / Pass (technical repeatability) | — |

## Section-3 walk-item coverage

The 12 livestock-worker-specific walk items of the prompt are mapped onto the seven gate documents so none is dropped:

| Walk item | Covered in |
|---|---|
| 1 Identity / role / hire | 01-exposed, 02-reachable |
| 2 Best & worst assignment / conditions | 02-reachable, 04-effective |
| 3 Skills, certifications, training | 01-exposed, 02-reachable, 04-effective |
| 4 Scheduling, capacity, standing duties | 02-reachable, 03-executed |
| 5 Task assignment & review/delegation | 01-exposed, 05-observable-recoverable (LW-14) |
| 6 Payroll, morale, retention | 06-settled-durable |
| 7 Safety, PPE, health | 02-reachable, 05-observable-recoverable |
| 8 Performance, coaching, autonomy | 01-exposed, 04-effective |
| 9 Duties & herd/crop/machine interactions | 04-effective |
| 10 Failure modes | 05-observable-recoverable |
| 11 Observation, status, next enabling tool | 05-observable-recoverable |
| 12 Economics, profit, invariants, repeatability | 06-settled-durable, 07-repeatable-economical |

## Findings summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | LW-01 |
| Medium | 3 | LW-13, LW-14, LW-17 |
| Low | 2 | LW-15, LW-16 |

Top findings: **LW-01** Night standing-duty rounds stamp care and skip care-task cost/settlement; **LW-13** double night-chore exposure clears in one recovery night; **LW-14** no `verifyTask` path for health-sensitive care/standing duties.

Exact fixes, positive and negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md). Method and non-goals: [verification.md](verification.md).

## Resolved since prior audit

- **LW-A1 (prior Medium, "no night premium path found") — resolved.** `TASK_KIND_SPECS.night_check`/`lambing_watch` now publish `nightPremiumMultiplier: 1.25` and `planChore` books `nightPremiumCents` into pay (`src/farmbench/engine/task-assignments.ts:63,71,1071-1075`), which `settleWorkerPay` settles once.
- Prompt-listed resolved items still hold in source: per-role wage bands with caller override refused (`tools/registry/labor.ts:430-486`), overtime multiplier (`labor.ts#updateWorkerDay`), `orderHours = 0` at Night (`labor-system.ts:756-758`), `MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts:68,891`), `regulatorStandingView` present in `engine/reputation.ts`, standing duties using present/late/no_show status and the 7-day bedding window being a real nightly health debit (`care.ts:415-417`; `livestock-tick.ts:564-578`).
- **LW-01 re-confirmed still open** (see 03/04/06 and findings). The prompt's historical LW-02..LW-12 could not be individually reconstructed from the archived folder (only LW-A1..LW-A3 were archived); this re-audit derives current findings from source and assigns new IDs, preserving LW-01 for the re-confirmed gap.
