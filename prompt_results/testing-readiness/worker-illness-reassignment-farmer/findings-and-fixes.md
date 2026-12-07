# Findings and fixes

Counts: Critical 0, High 0, Medium 0, Low 1.

## WI-1 (Low): Recovery and a new illness onset can occur in the same Night

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/labor-system.ts:691-698` (decrement/clear) and `:836-845` (onset roll)
- **Why**: Both run in the same per-worker iteration. When the last illness day elapses, `illness` becomes undefined, and the subsequent independent 0.3% roll can immediately assign a new absence. The hand may never be observed available between the two, which weakens the "recovery restores availability" contract. The duration remains bounded and persisted, so no order is lost or duplicated.
- **Exact fix**: Roll new illness only when the worker was not ill at the start of the Night (capture `wasIll` before the decrement), or apply the onset roll before the recovery decrement. Add a test that a worker with `daysRemaining === 1` either recovers or stays ill, never transitions recovered→ill in one Night.
- **Positive regression scenario**: force the onset draw to fire while `daysRemaining === 1`; assert the worker is available for at least one day before a new illness can start.
- **Negative regression scenario**: a worker with `daysRemaining === 3` decrements to 2 and cannot be re-rolled while still ill; assert the duration never exceeds 4.

## Guarded, not reported as findings

- Seeded deterministic onset and bounded duration (`labor-system.ts:278-310`; `invariants-foundation.ts:450-453`).
- Availability exclusion and active-order pause (`labor.ts:452-463`; `scheduler/index.ts:800-817`).
- Reassignment without loss/duplication (`delegation.ts:668-716`; `scheduler/index.ts:1290-1301`).
