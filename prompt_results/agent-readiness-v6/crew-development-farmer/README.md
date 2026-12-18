# Agent-readiness audit — The crew-development farmer

**Overall verdict: Partially functional.** Technical support for the worker-record loop (hire → specialty → certify → spend limit → roster → score → settle) is present in current source, but several advertised worker-record controls are not reachable through the provider-facing schema, one safety credential is a dead gate, and the newly added over-authority rejection code is not registered and therefore becomes a dispatcher `HARNESS_ERROR`. Economic viability is **Not verifiable** from source alone; no runtime season was re-probed.

## Evidence basis (recorded before findings)

| Item | Value | Source |
|---|---|---|
| Fixed seed | `1` (operator-specified probe seed; not executed) | prompt §2; `src/farmbench/runner/scripted.ts#scriptedRun` default seed `'1'` |
| Ruleset | `realism_v1` (default) | `src/farmbench/engine/run-config.ts:233`; `src/farmbench/runner/run-provenance.ts:69` |
| Opening scenario/state | `farm-year-1y` baseline opening (365-day) built by `src/farmbench/engine/scenario.ts#buildStartingState`; opening seed `farmbench` | `src/farmbench/runner/scenario-library.ts:78-84`; `src/farmbench/engine/scenario.ts:313` |
| Active domains | derived at runtime from state by `src/farmbench/engine/active-domains.ts#activeDomains` (`farm`, `machinery`, `storage`, plus `livestock`/`apiary` if present); `manage_workforce` itself has no domain prerequisite | source-verified |
| Horizon | 365 crop-year days / 4 phases / 1,460 ticks | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#PHASES_PER_DAY`, `#TICKS_PER_CROP_YEAR`; `lat.md/simulation.md` |
| Runtime probe | **Not re-probed.** No dispatcher, model provider, test suite, check chain or simulator run was executed. All findings are source-derived or read from committed artifacts. | operator constraint |

Claim labels used below: **source-verified** (derived from current source), **committed-artifact** (committed JSON is dated evidence, not proof of today's runtime), **historical** (prior audit lead only), **runtime-probed** (none in this audit).

## Stage documents

1. [01-orientation.md](01-orientation.md) — `get_hire_market`, `get_worker_performance`, `manage_workforce action=gaps`, observation `readiness`.
2. [02-specialties.md](02-specialties.md) — `manage_workforce action=specialty`, skill floors, recovery via `train_worker`, qualification and harvest effect.
3. [03-certification-training.md](03-certification-training.md) — `train_worker` vs `manage_workforce action=certify`, named safety certificates, certification gates, ledger.
4. [04-spend-authority.md](04-spend-authority.md) — `manage_workforce action=spend_limit`, `delegate_work_order`, `APPROVAL_REQUIRED`, units and recovery.
5. [05-rosters.md](05-rosters.md) — `manage_workforce` roster/`spray_duty`/`run_round`/`gaps`, `advanceStandingDuties`, attendance, owner-only, overdue, duplicate retry.
6. [06-scores.md](06-scores.md) — quality/reliability/review-discipline separation, Night folds, conduct, withholding.
7. [07-profit.md](07-profit.md) — hiring/training/cert/wages/incidents/work-quality vs output and terminal NAV.

## Findings summary

See [findings-and-fixes.md](findings-and-fixes.md). Counts: **2 High, 7 Medium, 4 Low** (0 Critical). Top findings:

- **CD-01 (High)** — `AUTHORITY_EXCEEDED`, the new `setSpendLimit` guard path, is an unregistered tool code and is converted by the dispatcher into a `HARNESS_ERROR` recorded in `session.harnessErrors`.
- **CD-02 (High)** — a matching production specialty satisfies `operatorQualifiedForOperation` for every operation except spray without any named safety certificate; `evaluateWorkSafety`'s `equipment_operation → equipment_training` gate has no live caller. (Prior `CW-02` / `F-CW-01`, still open.)
- **CD-03 (Medium)** — `verify_task` cannot express `outcome`/`reviewerId` and `set_autonomy_policy` cannot express `autoVerify` through the provider-facing schema, so the agent can only approve work and cannot grant foreman self-review.

## Resolved since prior audit

The prompt's "Current implementation notes (post-remediation)" name `CW-01`, `CW-03` as resolved and `CW-02` as still open. Current source confirms the first two are resolved and the third remains open; see the dedicated "Resolved since prior audit" subsection in [findings-and-fixes.md](findings-and-fixes.md). The named matching report `prompt_results/agent-readiness-v6/crew-development-farmer/findings-and-fixes.md` did not exist at audit start (the target folder was created by this run), so no prior report text was consulted; only the prompt's inline notes and a sibling audit were treated as historical leads.

## Verification

See [verification.md](verification.md) for what was checked, how, and what remains unverifiable without a runtime probe.
