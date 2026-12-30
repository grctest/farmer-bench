# Stage 5 — Booking, lead time and capacity

**Stage verdict:** Partially functional.
**Evidence class:** source-verified.

## 7-gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `run_residue_test` (`lotId`+`testKind`), `cancel_residue_test` (`lotId`). |
| Reachable | Pass | No capacity, labour, machine or certification prerequisite; no `available()` predicate. The screen is instantaneous (no queue). |
| Executed | Pass | Validation rejects empty `lotId`, bad `testKind`, unknown lot, non-tested product. Withdrawal/quarantine/hold gates run before any fee. |
| Effective | Partial | Inventory mutation persists; fee posts once per call; `testKind` ignored (LAB-M1). |
| Observable / recoverable | Partial | `alreadyTested`, `reTest`, `feePosted` are returned; cancellation is a no-op (LAB-L1). |
| Settled / durable | Partial | Fee posts to ledger and cash; a persisted passing result replays free (idempotent by early return). A failed result does **not** replay free (LAB-M2). |
| Repeatable / economical | Partial | Second free pass-replay works; failed-lot idempotency does not. |

## Idempotency trace

- Passing lot: `persisted.tested && !retest` → returns `OK` with `alreadyTested:true`,
  `feePosted:false`, `state` unchanged (`food-safety-residue-lab.ts:256-273`).
- Failed lot, `residueTestRetests < 1`: `retest = true` → draws a salted retest
  (`retestAttempt: retestCount + 1`), charges another 1,500c and rewrites
  `residueTestResult` (`:293-295`). Because the *first* failure does not increment
  `residueTestRetests`, the very next call is that retest. This contradicts the tool
  description ("Replaying the same lot returns the persisted result without a second
  charge") — **LAB-M2**.
- After `residueTestRetests === 1` and a second failure: `reTestExhausted:true`, no fee,
  state unchanged.
- `cancel_residue_test` never mutates state: `UNKNOWN_LOT` for absent/untested,
  `ALREADY_TESTED` otherwise (**LAB-L1**).

## Withdrawal units / tick advance

- Withdrawal fields are integers (`withdrawalTicks`), converted with
  `Math.ceil(ticks/PHASES_PER_DAY)` for display.
- `runTick` advances `clock.phase`/`ticks` each call; no lab job is scheduled, so the
  screen is synchronous.

## Findings

- **LAB-M2** (High-value idempotency), **LAB-M1**, **LAB-L1**.
