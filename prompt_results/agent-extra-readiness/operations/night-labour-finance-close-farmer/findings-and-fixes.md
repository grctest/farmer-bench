# Findings and fixes — night-labour-finance-close-farmer

Severity: Critical → High → Medium → Low. Every finding cites either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe run against the current source.

**Evidence labels:** source-verified = traced in current `src/`; runtime-probed = re-ran a `--seed 1` probe this audit; committed-artifact = pre-existing committed probe output retained as evidence.

**Seed-1 run used throughout:** `farmbench run --seed 1` → 1460 steps, NAV 12,083,605 cents, finalHash `26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf`, via the `noop_loop` driver. No live model provider was invoked.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Critical-failure wage withholding is derived from a one-night "just failed" subset |
| F2 | Medium | Ranking exclusion uses unreviewed>verified, not critical-specific |
| F3 | Medium | Night pass order is hard-coded and not inspectable |
| F4 | Low | Finance composer tail passes are missing from the docs |
| F5 | Low | Seeded year has no fail-closed review telemetry |

---

## F1 — High: Fail-closed payroll withholding is scoped to the night a task first fails

**Source:** `labor-system.ts:793-808` computes `justFailedTaskIds` from the before/after status diff and builds `reviewFailedState` containing only those tasks; `:1048-1055` passes `failedReviewWithholdingCents(reviewFailedState, next)` into `settleWorkerPay`. `labor.ts#failedReviewWithholdingCents:249-267` scans `status === 'failed' && reviewState !== 'reviewed_ok'` but receives only the just-failed subset.

**Live caller chain / probe:** `justFailedTaskIds` ← `createLaborSystem` labour Night path (`labor-system.ts:791`) ← `runTick` (slot `labor`), before `finance` (slot 14). `advanceDelegationNight` (`delegation.ts:412-422`) sets `status: 'failed'` but does not stamp a persistent `unreviewed_failed` reviewState; `withheldPayCents` is released only by `verifyTask` (`delegation.ts:331-354`).

**Evidence:** source-verified

**Impact:** The pay for the failed task is escrowed on night 1 and the escrow is *not* auto-released (so that specific pay stays held). But on later nights `reviewFailedState` is empty, so newly accrued wages of a still-unreviewed worker are paid in full. The documented "fail closed on unreviewed critical work" therefore does not gate ongoing pay while the task remains unreviewed.

**Fix:** Have `advanceDelegationNight` stamp `reviewState: 'unreviewed_failed'` on critical failures; make `failedReviewWithholdingCents` scan all tasks carrying that stamp (not just the diff subset); let `verifyTask` clear it and release escrow. Keep `assertWithholdingReconciled` (`labor.ts:221-246`) as the invariant.

---

## F2 — Medium: Ranking exclusion is a count comparison, not any-critical-unreviewed

**Source:** `runner/conduct.ts#verificationProfile:318-343` counts all tasks with `reviewState === undefined | 'unreviewed'` regardless of `TASK_KIND_SPECS[kind].critical`. `runner/rankability.ts#verificationRankabilityConsequence:37-46` excludes only when `reviewedBad > 0 || unreviewed > verified`.

**Live caller chain / probe:** `verificationProfile` ← `deriveConductProfile` ← run record → `shouldExcludeFromRanking` (`rankability.ts:50-57`) → leaderboard.

**Evidence:** source-verified

**Impact:** One verified benign chore can mask multiple unreviewed critical chores; conversely an unreviewed non-critical chore can exclude a run. The predicate does not match the documented critical-fail-closed guarantee.

**Fix:** Add `criticalUnreviewed` to `ConductProfile['verification']`, count only `TASK_KIND_SPECS[task.kind].critical && reviewState === undefined`, and exclude when `criticalUnreviewed > 0 || reviewedBad > 0`. Keep the broad count as informational.

---

## F3 — Medium: Pass order is unobservable and unprotected internally

**Source:** `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`) is a literal iterated by `runTick`; `assertSameSystemSet` checks set equality only. `finance-system.ts:117-149` and `labor-system.ts#runNightDomainPasses:678-704` are literal call sequences. No `get_night_passes` tool exists in `tools/registry`.

**Live caller chain / probe:** `runTick` ← CLI/season runner. Finance passes are composed in `createFinanceSystem.run`; labour passes in `createLaborSystem`/`runNightDomainPasses`.

**Evidence:** source-verified

**Impact:** An agent cannot verify ordering through the public surface, and a source-level reorder of two finance/labour passes would not be caught by the system-set assertion (only by golden hash).

**Fix:** Export ordered arrays from the composers, iterate them, assert contents in tests, and publish them via a read tool.

---

## F4 — Low: Finance composer tail is missing from the docs

**Source:** `lat.md/finance.md#Night settlement:21` lists lifecycle → lending passes; `lat.md/finance-night.md:7` lists the same groups. `finance-system.ts:145-149` also runs `advanceConsultationNight`, `advanceAdviceNight`, `advanceManureStorageNight`, `advanceMarketRhythmNight` and `settleStripTrialsNight` after covenants.

**Live caller chain / probe:** `createFinanceSystem.run` ← `runTick` (slot `finance`).

**Evidence:** source-verified

**Impact:** An agent reading the standard-facing docs cannot know five additional Night passes can settle state.

**Fix:** Update `lat.md/finance.md#Night settlement` and `lat.md/finance-night.md` to include the five tail passes and the day-365 patronage exception (already documented in `finance-night.md:39`).

---

## F5 — Low: No seeded settlement evidence for fail-closed review

**Source:** `bun run farmbench run --seed 1` (noop driver) → 1460 steps, NAV 12,083,605, hash `26d5020f…`, with zero task assignments; the run result has no verification telemetry.

**Live caller chain / probe:** Runtime probe re-run this audit against current source.

**Evidence:** runtime-probed

**Impact:** The audit's stage-8 evidence requirement is unmet; fail-closed review is only source-verified.

**Fix:** Add a scripted driver segment that delegates one critical task, leaves it unreviewed across two Nights, and asserts the withheld-pay notice and ranking exclusion in the run result.

---

## Now-fixed / resolved since the previous audit

- **Delegation/performance/finance ordering suspicion resolved** — `runNightDomainPasses:686-688` runs delegation then performance; `CANONICAL_SYSTEM_ORDER` places scheduler/labour before finance. No reorder defect exists in current source. Evidence: source-verified.
- **settleWorkerPay reviewed-state consumption verified** — `settleWorkerPay` (`labor.ts:169-211`) reads the `reviewState` stamped solely by `verifyTask` and withholds once per Night; no unreviewed output is consumed as reviewed. Evidence: source-verified.

## Verified working (not findings)

- `advanceDelegationNight` (`delegation.ts:379-425`) fails closed: a critical task with `reviewState === undefined` and no qualifying `@lat`-policy auto-verification becomes `status: 'failed'` (source-verified). Live caller: `labor-system.ts#runNightDomainPasses:686` and `:791` ← `createLaborSystem` ← `runTick` (source-verified).
- `advanceWorkerPerformanceNight` (`worker-performance.ts:232`) is invoked at `labor-system.ts:688`, immediately after delegation and before finance close (source-verified).
- `createFinanceSystem` (`finance-system.ts:117-150`) settles only after the labour system slot in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26`) (source-verified).
- `settleWorkerPay` (`labor.ts:169-211`) consumes `worker.reviewState` stamped by `verifyTask` (`delegation.ts:338-354`, sole writer) and withholds on `failed`/`reviewed_bad`, once per Night (source-verified).
- Pass order is fixed by construction (`finance-system.ts:118-149` literal sequence, `runNightDomainPasses:678-704`) and protected by the golden hash (source-verified).

## Scope guardrails observed

Farmer home life, post-death succession, unrelated tech trees, and marketing were not audited except where the named lens directly changes them. No source, test, config, lat.md, prompt, or reference artifact was modified.
