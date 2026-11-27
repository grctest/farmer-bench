# Stage 3 — Balance check

## Question

Is `assertLedgerBalanced` invoked on every posting/settlement path, or only by tests?

## Intended contract (docs)

`lat.md/finance.md#Ledger` (line 11) says `assertLedgerBalanced` "guards every state check." `lat.md/invariants.md#Invariant hub` (lines 7–11) says the hub is the only entry point callers use and runs ledger checks in fixed order. `lat.md/simulation.md#Tick ordering` (lines 13–17) says `runTick` advances the clock, runs systems, then checks invariants. `lat.md/cli-and-operations.md#Verification depth` (lines 37–40) says `verify-run` runs domain invariants before archive verification.

## What works

- **Live caller confirmed:** `src/farmbench/engine/state/invariants.ts:24` imports it and `#assertLedger:696-709` calls `assertLedgerBalanced(state.ledger)` at line 698, then checks `accountBalanceCents(ledger, 'cash') === state.finance.cashCents` (699–701) and term-loan equality (702–709).
- The hub is reached on the canonical tick path: `src/farmbench/engine/tick.ts#runTick:72-98` calls `assertStateInvariants(current)` at line 95 (default `validate: true`). Other live callers: `src/farmbench/engine/facade.ts:154,210,270`, `src/farmbench/engine/effects.ts:113`, `src/farmbench/engine/scheduler/index.ts:682`, `src/farmbench/cli/commands/verify-run.ts:28`, `src/farmbench/engine/scenario.ts:473`.
- `assertLedgerBalanced` itself checks both the sum of all account debits vs credits and every individual posting's entries (`ledger.ts:203-234`), so a corrupted journal row is also caught.
- The 6-test ledger suite confirms detection: a hand-created unbalanced posting throws `/not balanced/` (`tests/unit/engine/ledger.test.ts:56-63`), and the property suite reconciles every accepted posting stream (`:68-98`).
- End-to-end evidence: `--seed 1` 1460-tick season → 393 postings, `assertLedgerBalancedPasses: true`, `cashCents: 8240845` equal to `financeCashCents: 8240845`.

## What is broken or missing for an AI agent

- **The "every persisted read" half of the doc is false.** `src/farmbench/persistence/persisted-json.ts#parsePersistedState:76-98` validates only shape (`requireRecord`, `requireArray`, `requireFiniteNumber`); it never calls `assertStateInvariants`. Probe: `parsePersistedStateThrewOnUnbalancedLedger: false` while `assertLedgerBalancedThrewOnSameLedger: true` on the same tampered state, and the parsed ledger carried the inflated `10012345` cash debits. `verify-run` does call the hub on its read state, but ordinary replay/read paths do not.
- The check is **balance-only**: it cannot detect that a balanced posting was written after a period was closed, because no closed-period fact exists in `LedgerState` (stage 5/7).

## Fix

1. Call `assertStateInvariants(parsed)` at the end of `src/farmbench/persistence/persisted-json.ts#parsePersistedState:76` (or add an explicit `assertLedgerBalanced(state.ledger)` there), so a tampered or unbalanced persisted state fails at the boundary instead of being replayed.
2. Extend `assertLedger` (`src/farmbench/engine/state/invariants.ts:696`) with the period-consistency check once a closed marker exists: every posting with `day <= closedThroughDay` must be the authorized close posting or carry a recorded reopen authorization.
3. Align `lat.md/invariants.md#Invariant hub` with whichever read paths actually validate after the change.

## Evidence citations

`src/farmbench/engine/ledger.ts#assertLedgerBalanced:203-234`; `src/farmbench/engine/state/invariants.ts#assertLedger:696-709`; `src/farmbench/engine/tick.ts#runTick:72-98`; `src/farmbench/engine/facade.ts:154,210,270`; `src/farmbench/cli/commands/verify-run.ts:28`; `src/farmbench/persistence/persisted-json.ts#parsePersistedState:76-98`; `tests/unit/engine/ledger.test.ts:56-63`; `--seed 1` probe fields `unbalancedProbe`, `persistedReadProbe`, `season.assertLedgerBalancedPasses`.
