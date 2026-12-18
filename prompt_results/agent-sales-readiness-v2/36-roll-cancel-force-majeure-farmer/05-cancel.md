# Stage 5 — Cancel

Question: does `cancel_forward_contract` apply a spot buyback price and cancellation penalty?

## The handler is real

`src/farmbench/tools/registry/advanced-systems.ts#cancelForwardContractTool` (1779–1948),
registered as `cancel_forward_contract`, `domain: markets`, `phase: '*'`.

1. Resolves `contractId` and requires `open` (1790–1804).
2. Reads the engine spot quote (1806) and refuses without one.
3. Calls `contractCancelOutcome` (`marketing-contracts.ts:1592-1645`) with remaining quantity, the
   persisted contract price and the engine spot (1821–1826). The buyback is
   `spot + FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` (15¢), and the fee is the shortfall band
   midpoint (12.5¢/bu) unless an in-band override is supplied.
4. Refuses with `INSUFFICIENT_FUNDS` if a negative net exceeds cash (1835–1844).
5. Posts the spread (`contracted − buyback`) and the fee as separate balanced entries (1845–1901).
6. Rewrites the contract with `cancelledForwardTerms({})` → `status: 'cancelled'`, all delivery and
   settlement fields zeroed (`marketing-plan.ts:697-731`).

So the intended answer is "yes": engine-derived buyback price, a separate cancellation penalty, and
a real cash settlement.

## Why it cannot happen

### C1 [Blocker] `cancelled` is not an allowed contract status in the invariant hub

- **Where:** `src/farmbench/engine/state/invariants.ts#assertMarket` (1752–1856) rejects any status
  outside `['open','pending_payment','settled','defaulted']` (1805–1807). The handler writes
  `cancelled` (`advanced-systems.ts:1902-1911` → `marketing-plan.ts:729-731`).
- **Why it matters:** `assertMarket` runs from `assertStateInvariants` (invariants.ts:168), and the
  dispatcher validates every non-read-only result before committing
  (`src/farmbench/runner/dispatcher.ts:1618-1639`). The handler's `OK` is discarded and the agent
  receives `VALIDATION_ERROR` with reason `INVARIANT_VIOLATION`; the ledger legs are discarded too.
  A direct (non-dispatcher) caller would commit a state that throws at the next Night close.
- **Evidence:** runtime-probed with `--seed 1` play dispatcher, on an open forward
  `FWD-0-1-0001`:
  `{"ok":false,"code":"VALIDATION_ERROR","data":{"tool":"cancel_forward_contract","reason":"INVARIANT_VIOLATION","message":"forward contract FWD-0-1-0001 is invalid"}}`.
- **Fix:** in `assertMarket`, treat excused statuses explicitly (import `isExcusedContractStatus`
  from `info-state.ts`): for `relieved`/`cancelled` require zero delivered/shortfall, `settlementCents`
  `0` or `null`, zero receivable, and skip the `status !== 'open'` sum-to-quantity rule (1846–1851).
  Keep the deferred-pay term checks only for non-excused statuses. Add a unit case that cancels and
  then validates state.

### C2 [Low] Buyback cannot accrue and leaves no standing trace

- **Where:** `advanced-systems.ts:1835-1844` refuses instead of using
  `src/farmbench/engine/ledger.ts#payOrAccrue` (the Night shortfall path uses
  `payOrAccrue`, `marketing-contracts.ts:1351-1357`).
- **Why:** a cash-poor farm cannot buy back even when the accrual path exists elsewhere; and
  cancellation changes no buyer standing or `marketSalePaths` record, so the counterparty sees
  nothing.
- **Fix:** use `payOrAccrue` for the net cost and record a bounded cancellation entry against the
  buyer, or document why cancellation is standing-neutral.

### C3 [Low] In-band caller fee override (see B2).

## Verdict for the stage

**Fails.** Buyback and penalty math are engine-derived and posted, but **C1** guarantees the state is
rejected, so no cancellation ever settles.
