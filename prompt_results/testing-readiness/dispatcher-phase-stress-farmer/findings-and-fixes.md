# Findings and fixes - dispatcher / phase-budget stress farmer

## 1. HIGH - Batch rollback is documented but not implemented

- Evidence: `src/farmbench/runner/dispatcher.ts#invokeBatch` (1766-1858) runs each call and never restores the snapshot; the comment at 1809-1811 states calls apply independently. `lat.md/tools.md:21` still says "transactionally with rollback" and `lat.md/runner-internals.md` describes batch rollback. `CHANGELOG.md` documents the change to independent application.
- Impact: the prompt's expectation "a failure mid-batch must roll back earlier calls" fails. Earlier reservations/charges persist after a later rejection.
- Fix: decide the contract. If independent application is intended, rewrite the two doc sections and remove the unused rollback exports (`restoreSessionMutable` re-export at dispatcher.ts:106-110) and the snapshot's rollback framing. If rollback is intended, call `restoreSessionMutable(session, snapshot)` on the first failure and return the partial results with `rolledBack: true`.

## 2. MEDIUM - Documented 12-call round cap does not exist

- Evidence: `lat.md/tools.md:23` cites `MAX_TOOL_CALLS_PER_ROUND` (12); `src/farmbench/runner/limits.ts` has no such constant and `invokeBatch` accepts any length. `CHANGELOG.md` states the cap was removed.
- Fix: update the doc to the current governor set (64 KiB per call, round budget, farm budgets), or re-introduce the cap.

## 3. LOW - Raw-call-id idempotency entries are write-only

- Evidence: `src/farmbench/runner/dispatcher.ts#rawCallIdKey`/`rememberRawCallId` (909-919); no read exists.
- Impact: dead entries accumulate in `session.idempotency` until the phase clears it; the intended replay protection for guard rejections is absent.
- Fix: read the key in `invokeToolDispatch` before re-running a rejected call, or delete the writer.

## 4. INFO - Telemetry lock ordering uses locale comparison

- Evidence: `src/farmbench/runner/dispatcher.ts:640` sorts `phaseLocks` with `localeCompare`.
- Impact: none on state or hashes (telemetry is not hashed), but output order can differ across host locales, unlike `compareCodeUnits` used on hashed paths.
- Fix: use `compareCodeUnits` for consistency.

## Checks that held

- Phase limits 10/10/10/0 (+10 reflection, 40/day) are enforced; `ROUND_BUDGET_EXHAUSTED` at the limit; automatic phase close at exhaustion with `phaseClosed` diagnostics.
- Night mutations rejected with `PHASE_NOT_ALLOWED`; reads, dry-run previews and phase tools remain callable.
- callId conflict detection and exact-repeat caching prevent stale replay and double posts.
- Misplaced phase-advance calls and mixed certification exams are rejected up front.
- Sleep is bounded to 2..30 days, clamped to the horizon, and cascades are bounded by 5 transitions per day with a bankruptcy break.
- Result status derives from the code; unregistered codes are refused.
- Every dispatched phase commits a snapshot and transcript.
