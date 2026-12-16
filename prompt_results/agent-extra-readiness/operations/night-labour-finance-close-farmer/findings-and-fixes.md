# Findings and fixes — Night labour, delegation and finance close

Verdict **READY-WITH-GAPS**: the order is canonical and withholding fails closed, but the
owner-only branch skips delegation and withheld pay has no release path here.

## F1 [Medium] Owner-only farms skip the delegation Night pass

- **Where:** `src/farmbench/engine/labor-system.ts:630-637` calls `runNightDomainPasses(alone, clock, seed, isNight, ...)`; `runNightDomainPasses` (`:518-530`) runs `advanceDelegationNight` only when the fourth argument is false. In the hired-labour branch the flag is true because delegation ran at `:646-662`; in the owner-only branch it is true merely because it is Night.
- **Why:** the adjacent comment claims the owner-only branch advances "every domain pass the hired-labour path runs", but delegation is skipped, so overdue critical owner tasks never fail closed at Night and never trigger withholding.
- **Fix:** pass `false` in the owner-only branch (or rename the parameter to `delegationAlreadyAdvanced` and set it only where true).
- **Evidence:** source-verified.

## F2 [Medium] Withheld pay has no release path in settlement

- **Where:** `src/farmbench/engine/labor.ts#settleWorkerPay` (:391-433) accumulates `withheldPayCents` but never pays it back; the notice points at `verify_task`.
- **Why:** even after a task is reviewed OK, the withheld amount stays on the worker unless some other tool pays it, so a correct review may not recover the wage.
- **Fix:** at Night, release `withheldPayCents` when no failed-unreviewed task remains, with a ledger entry and notice.
- **Evidence:** source-verified.

## F3 [Low] Night domain pass order is unasserted

- **Where:** `labor-system.ts#runNightDomainPasses` (:518-545).
- **Why:** only source order encodes delegation → reliability → performance → ... → finance; a reorder would not fail any test.
- **Fix:** name the ordered list and assert it.
- **Evidence:** source-verified.

## F4 [Low] Unreviewed critical items are not surfaced before the failing Night

- **Where:** observation/tool views; the task list is on state but no pending-review summary exists.
- **Fix:** publish `pendingCriticalReviews` with ids and hours.
- **Evidence:** source-verified.

## F5 [Low] Scoring is not gated by unreviewed critical work

- **Where:** the fail-closed consequence is wage withholding (`failedReviewWithholdingCents`), not a score input.
- **Why:** the prompt expects payroll/scoring to block; only payroll reacts.
- **Fix:** either document the intended consequence or feed the failed task into the labour-quality score.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `advanceDelegationNight` fails overdue unreviewed critical tasks and records `unreviewed_critical` (delegation.ts:580-657).
- **source-verified** the finance system settles only at Night and the `finance` system runs after `labor` in the canonical order (finance-system.ts:140; tick.ts:26-43).
- **source-verified** payroll withholds failed-unreviewed critical hours and emits an enabling notice (labor-system.ts:955-975; labor.ts:391-433,469-487).
- **source-verified** `runTick` rejects reordered or incomplete system sets (tick.ts:104-215).
