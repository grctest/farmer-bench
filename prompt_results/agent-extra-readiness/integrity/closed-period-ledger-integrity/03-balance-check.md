# Stage 3 — Balance check

**Question.** Is `assertLedgerBalanced` invoked on every posting path, or only in tests?

**Verdict.** Works. It is called by the ledger writer itself, by `closePeriod`, by the full invariant hub that runs at every Night close, after every mutating tool call and on every persisted read, and by the scripted runner and the dashboard route. No gap found in this stage.

## What the design promises

- `lat.md/finance.md#Ledger` (finance.md:13): `assertLedgerBalanced` "guards every state check".
- `lat.md/invariants.md#Invariant hub` (invariants.md:15): the hub enforces ledger cash equal to `finance.cashCents` and term loans equal to the finance balances.
- `lat.md/simulation.md#Farm state and invariants` (simulation.md:37–39): one fail-fast gate is reached at the Night close, on snapshot reads and after mutating tool calls.

## What the code does

`src/farmbench/engine/ledger.ts#assertLedgerBalanced` (ledger.ts:438–514):

1. sums every account row and rejects global `debits !== credits` (ledger.ts:439–451);
2. walks every posting, re-runs `validatePostingEntries` on its entries, re-checks the posting's own debit/credit equality, and rejects empty or duplicate `onceKey`s (ledger.ts:452–490);
3. recomputes the account rows from the journal and rejects any row that differs, plus any journal entry posted to an unregistered account (ledger.ts:491–513).

Live callers (`rg assertLedgerBalanced src/`):

| Caller | Location | Reached from |
|---|---|---|
| `postLedgerEntry` (on `next`) | ledger.ts:264 | every posting, engine and tools |
| `closePeriod` (on entry) | ledger.ts:614 | `close_period` tool (finance-tax.ts:404) |
| `assertLedger` in the invariant hub | `src/farmbench/engine/state/invariants.ts`:1234 | `tick.ts`:117 (Night close / `validateAlways`), `dispatcher.ts`:1620 (every mutating tool result), snapshot reads (`snapshot-storage.ts`:354, `run-store.ts`:1054, `run-manifest.ts`:114), facade create/restore (`facade.ts`:218, 278, 333, 382), opening scenario (`scenario.ts`:831) |
| `src/farmbench/runner/scripted.ts` | scripted.ts:967 | scripted runner |
| `src/_elysia/app/src/routes/runs.ts` | runs.ts:764 | dashboard run detail |

The cheap summary tier (`assertSummaryInvariants`, invariants.ts:243–273) runs after every phase tick (`tick.ts`:109) and checks `accountBalanceCents(state.ledger, 'cash') === state.finance.cashCents` plus safe-integer counters. The full hub's ledger check is heavier and runs on the Night-close/snapshot cadence.

## What works

- The writer cannot return an unbalanced ledger: `postLedgerEntry` asserts its own output.
- The assertion is stronger than a debit/credit total: it proves the stored account rows are exactly the journal projection and that once keys are unique.
- The hub is a real live consumer, not a test-only export: it is wired into the tick pipeline, the dispatcher, persistence reads and run restore.
- Cash reconciliation has its own check in both tiers (hub at invariants.ts:1235, summary at 247).

## What is not covered here

`assertLedgerBalanced` says nothing about `closed`/`closedAtTick` consistency with the `period_closed:<year>` markers, or about posting ticks relative to a close. That is the subject of **F4** (stage 7) and **F7** (stage 8). It also does not validate that a posting's stored `day`/`phase` agree with its `tick`; the invariant hub validates the clock but not each posting's clock fields.

## Evidence used

- source-verified: ledger.ts:438–514, 264, 614; invariants.ts:243–273, 1233–1271; tick.ts:109, 117; dispatcher.ts:1620.
- static-chain: `runTick` → `assertStateInvariants` → `assertLedger` → `assertLedgerBalanced`; `invokeToolCore` → `assertStateInvariants` → `assertLedgerBalanced`.
- committed-artifact: `lat.md/finance.md`, `lat.md/invariants.md`, `lat.md/simulation.md`.
