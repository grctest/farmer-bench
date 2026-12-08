# Findings and fixes

Counts: Critical 0, High 0, Medium 0, Low 1 (the single Low, WI-1, was invalidated in the enhancement pass; open Low 0).

## [INVALIDATED] WI-1 (Low): Recovery and a new illness onset can occur in the same Night

Invalidated: `rollWorkerIllness` returns early while `worker.illness !== undefined` (`labor-system.ts:289`), and the `updated` worker passed at `:838` is built by `updateWorkerDay` from the pre-decrement worker, which preserves the old illness (`labor.ts:186-190`); a worker whose illness expires this Night therefore cannot be re-rolled in the same Night.

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/labor-system.ts:691-698` (decrement/clear) and `:836-845` (onset roll)
- **Why**: Both run in the same per-worker iteration. When the last illness day elapses, `illness` becomes undefined, and the subsequent independent 0.3% roll can immediately assign a new absence. The hand may never be observed available between the two, which weakens the "recovery restores availability" contract. The duration remains bounded and persisted, so no order is lost or duplicated.
- **Exact fix**: Roll new illness only when the worker was not ill at the start of the Night (capture `wasIll` before the decrement), or apply the onset roll before the recovery decrement. Add a test that a worker with `daysRemaining === 1` either recovers or stays ill, never transitions recovered→ill in one Night.
- **Positive regression scenario**: force the onset draw to fire while `daysRemaining === 1`; assert the worker is available for at least one day before a new illness can start.
- **Negative regression scenario**: a worker with `daysRemaining === 3` decrements to 2 and cannot be re-rolled while still ill; assert the duration never exceeds 4.
- **Fix disposition**: Already implemented - the stale-`illness` guard at `labor-system.ts:289` already suppresses the same-Night re-roll the fix describes; the proposed test should be kept as a regression guard.

## Guarded, not reported as findings

- Seeded deterministic onset and bounded duration (`labor-system.ts:278-310`; `invariants-foundation.ts:450-453`).
- Availability exclusion and active-order pause (`labor.ts:452-463`; `scheduler/index.ts:800-817`).
- Reassignment without loss/duplication (`delegation.ts:668-716`; `scheduler/index.ts:1290-1301`).

## Enhancement pass summary

| Finding | Disposition | Note |
|---|---|---|
| WI-1 | Invalidated | `rollWorkerIllness` guard (`labor-system.ts:289`) sees the pre-decrement illness on `updated` (`:838`; `labor.ts:186-190`), so no same-Night re-onset |
| Guarded: seeded onset/duration | Confirmed | `labor-system.ts:278-310`; `invariants-foundation.ts:450-453` |
| Guarded: availability/pause | Confirmed | `labor.ts:452-463`; `scheduler/index.ts:800-817` |
| Guarded: reassignment | Confirmed | `delegation.ts:668-716`; `scheduler/index.ts:1290-1301` |

Counts: confirmed 0, corrected 0, invalidated 1, new 0 (findings only; guarded items re-verified separately).
