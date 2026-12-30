# 07 — Hub assertion

## Question

Does `assertStateInvariants` actually invoke the ledger balance check on each
posting, not just on demand?

## Verdict

**Pass.** The hub is a single composition root that includes the ledger check,
and it is called by the dispatcher after every state-changing tool call, by the
tick pass at Night / when validating, and by snapshot reads. Separately,
`postLedgerEntry` calls `assertLedgerBalanced` after every posting.

## Source trace

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 256)
  runs `STATE_INVARIANT_DOMAINS` in fixed order; the `ledger` domain invokes
  `assertLedger` (line 1310), which calls `assertLedgerBalanced(state.ledger)`
  (line 1311) and checks
  `accountBalanceCents(state.ledger,'cash') !== state.finance.cashCents`
  (line 1312).
- `src/farmbench/engine/ledger.ts#postLedgerEntry` (line 150) constructs the next
  ledger and calls `assertLedgerBalanced(next)` (line 264) on every posting.
- `src/farmbench/runner/dispatcher.ts:1660`: after a tool returns a mutated
  state, `assertStateInvariants(nextState)` runs; a failure is returned as a
  `VALIDATION_ERROR` / `INVARIANT_VIOLATION` envelope and the state is not
  committed.
- `src/farmbench/engine/tick.ts:109` calls `assertSummaryInvariants` on every
  tick; `tick.ts:122` calls `assertStateInvariants` when `validate` is on, and
  `facade.ts:337` calls it before a tick when validating.
- Persisted reads re-run the hub (`snapshot-storage.ts:378`,
  `run-manifest.ts:119`, `run-store.ts:1114`, `verify-run.ts:28`).

## Runtime probe evidence (`--seed 1`)

From `probes/probe-ledger-cash.seed1.out` → `hubAssertion`:

| Check | Result |
|---|---|
| `stateInvariantVerdicts` ledger domain | `{ domain: 'ledger', ok: true }` |
| `finance.cashCents + 1` | throws `ledger cash must equal the finance cash balance` |
| `cash` account `debitsCents + 1` | throws `ledger does not balance: debits 13131570 != credits 13131569` |
| Hub on every sampled phase | `ok: true` |

## What works

- The check is not advisory: tampering with either `finance.cashCents` or the
  ledger account row fails the hub with a specific message.
- The dispatcher refuses to commit a state that fails the hub, and the tick
  checks cash equality on every phase.
- `assertLedgerBalanced` is called inside the ledger writer, so a malformed
  posting cannot enter the journal even before the hub runs.

## Gaps

- There is no separate read-only tool or observation field that exposes the
  reconciliation verdict to the agent before it makes a decision (F-01). The
  agent can recompute the check from `get_balance_sheet` and `get_finance`, but
  it is not reported as a first-class field.
- `assertSummaryInvariants` (per-tick) does not call `assertLedgerBalanced`
  itself; only the full hub and `postLedgerEntry` do. Acceptable for cost, but
  noted as F-03.

## Evidence class

`runtime-probed`, `source-verified`, `doc-verified`.

