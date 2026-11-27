# Findings and fixes — night labour / finance close farmer

Severity: Critical → High → Medium → Low. Every finding cites a file/symbol with a live caller chain or a fixed-seed probe actually run. No full dispatcher negative/reorder probe was run; those claims are labelled source-verified.

---

## F1 — High: payroll escrow for an unreviewed critical failure lasts one Night

**Source:** `src/farmbench/engine/labor-system.ts:793-808` computes `justFailedTaskIds` from the before/after status diff around `advanceDelegationNight` and builds `reviewFailedState` containing only those tasks. `:1048-1055` passes `failedReviewWithholdingCents(reviewFailedState, worker)` to `settleWorkerPay`. `src/farmbench/engine/labor.ts#failedReviewWithholdingCents:249-267` filters `status === 'failed' && reviewState !== 'reviewed_ok'` — but receives only the just-failed subset.

**Live caller chain:** `justFailedTaskIds ← runNightDomainPasses/dedicated labour path ← createLaborSystem ← runTick` (slot `labor`) → `finance` (slot 14).

**Impact:** a critical task that stays unreviewed is failed on night 1 (pay withheld) and no longer "just failed" on night 2, so accrued wages are paid despite no review. "Fail closed on unreviewed critical work" is false for payroll beyond one Night.

**Fix:** have `advanceDelegationNight` stamp `reviewState: 'unreviewed_failed'` on critical failures; make `failedReviewWithholdingCents` scan all tasks with that stamp; let `verifyTask` clear it and release escrow. Keep `assertWithholdingReconciled` as the invariant.

---

## F2 — Medium: ranking exclusion is a count comparison, not any-critical-unreviewed

**Source:** `src/farmbench/runner/conduct.ts#verificationProfile:318-343` counts all tasks with `reviewState === undefined | 'unreviewed'`, regardless of `TASK_KIND_SPECS[kind].critical`. `src/farmbench/runner/rankability.ts#verificationRankabilityConsequence:37-46` excludes only when `reviewedBad > 0 || unreviewed > verified`.

**Impact:** one verified benign chore can mask multiple unreviewed critical chores; conversely an unreviewed non-critical chore can exclude a run. The predicate does not match the documented "critical unreviewed work fails closed" guarantee.

**Fix:** add `criticalUnreviewed` to `ConductProfile['verification']`, count only `TASK_KIND_SPECS[task.kind].critical && reviewState === undefined`, and exclude when `criticalUnreviewed > 0 || reviewedBad > 0`. Keep the existing broad count as informational.

---

## F3 — Medium: pass order is unobservable and unprotected internally

**Source:** `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`) is a literal iterated by `runTick`; `assertSameSystemSet` checks set equality only. `createFinanceSystem:117-149` and `labor-system.ts#runNightDomainPasses:677-704` are literal call sequences. No `get_night_passes` tool exists in `tools/registry`.

**Impact:** an agent cannot verify ordering through the public surface, and a source-level reorder of two finance/labour passes would not be caught by the system-set assertion (only by golden hash).

**Fix:** export ordered arrays from the composers, iterate them, assert contents in tests, and publish them via a read tool (stage 7).

---

## F4 — Low: finance composer tail is missing from the docs

**Source:** `lat.md/finance.md#Night settlement` lists lifecycle → lending passes; `finance-system.ts:145-149` also runs `advanceConsultationNight`, `advanceAdviceNight`, `advanceManureStorageNight`, `advanceMarketRhythmNight` and `settleStripTrialsNight` after covenants.

**Fix:** update `lat.md/finance.md#Night settlement` and `lat.md/finance-night.md` to include the five tail passes and the day-365 patronage exception.

---

## F5 — Low: no seeded settlement evidence for fail-closed review

**Source:** `bun run farmbench run --seed 1` (no-op driver) → 1460 steps, NAV 12,083,605, hash `26d5020f…` with zero task assignments; run result has no verification telemetry.

**Fix:** add a scripted driver segment that delegates one critical task, leaves it unreviewed across two Nights, and asserts the withheld-pay notice and ranking exclusion in the result.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Critical-failure wage escrow released after one Night |
| F2 | Medium | Ranking exclusion uses `unreviewed > verified`, not critical-specific |
| F3 | Medium | Night pass order is hard-coded and not inspectable/test-asserted |
| F4 | Low | Five finance tail passes undocumented |
| F5 | Low | Seeded year has no review telemetry to evidence fail-closed |

**Blockers to the lens:** ordering is correct and enforced by construction; fail-closed review is the weak seam (F1/F2), followed by observability/testability (F3/F5).
