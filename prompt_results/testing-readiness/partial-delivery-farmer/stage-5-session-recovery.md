# Stage 5 - session recovery

Scenario: after a rejected delivery the session must remain usable with no
half-applied mutation.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/invariants.md#Livestock and community`
- `lat.md/finance.md#Ledger`
- `lat.md/error-model#Validation boundaries`

## Source chain

- Handler exceptions are caught by `invokeToolCore`
  (`src/farmbench/runner/dispatcher.ts:1475-1493`): the candidate result is
  never assigned to the session state; a structured rejection envelope is
  returned and the raw call id is remembered.
- Every applied next state is validated: `assertStateInvariants(nextState)`
  runs before the session accepts it (`dispatcher.ts:1538-1555`), and an
  invariant violation is converted into a `VALIDATION_ERROR` with
  `reason: 'INVARIANT_VIOLATION'` while the previous state stays current.
- `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:121`)
  includes `assertLivestock` (line 156), `assertLedger` (line 166) and the other
  domain invariants.
- `assertLedgerBalanced` (`src/farmbench/engine/ledger.ts:429`) checks both
  account totals and every posting's debit/credit equality.
- Tool handlers return `{ state }` unchanged on their refusal branches (for
  example `saleGateForHerd` refusals in `registry-livestock-sales.ts`), and
  mutate local copies only after the gates pass.

## Observed outcome (from source)

- A thrown `RangeError` from `removeHeadAndValue`: rejection envelope, session
  state unchanged, no ledger post.
- A handler returning an invariant-violating state: rejected, state unchanged.
- The failure counter/lock applies to the failed call, not to the session.

## Classification

**Held.**
