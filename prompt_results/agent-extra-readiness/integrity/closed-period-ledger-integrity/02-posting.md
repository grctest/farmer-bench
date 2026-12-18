# Stage 2 — Posting

**Question.** When the agent or the Night path posts money, does `postLedgerEntry` validate debits equal credits before mutating state, and is every posting path forced through it?

**Verdict.** Yes for balance. `postLedgerEntry` is the single writer, it validates entries and requires debits to equal credits before it constructs the next ledger, and no other module appends a posting or edits account rows. The gap is the error shape: an imbalance or a closed-period refusal is a bare `TypeError`, which the dispatcher classifies as a harness fault (F2, detailed in stage 7).

## What the design promises

- `lat.md/finance.md#Ledger` (finance.md:11): "Every money movement is a balanced posting against a fixed chart of accounts. A posting that does not balance is rejected outright, so no subsystem can mint or lose cents by forgetting a contra leg."
- finance.md:15: `postLedgerEntry` "refuses a closed ledger, validates each entry, requires total debits to equal total credits, and appends a monotonic `POST-` sequence that survives rollback/replay".

## What the code does

`src/farmbench/engine/ledger.ts#postLedgerEntry` (ledger.ts:150–266) runs, in order:

1. **Closed check** (ledger.ts:161–168): if `ledger.closed === true` and (`closedAtTick` is absent or `clock.ticks <= closedAtTick`), it throws `TypeError('ledger period closed at tick … rejects further postings')`. The check deliberately precedes the once-key short-circuit so a replay at the closed tick cannot pass silently (comment at ledger.ts:157–160).
2. **Once-key short-circuit** (ledger.ts:169–174): a duplicate `onceKey` returns the same ledger.
3. **Entry validation** (ledger.ts:175 → `validatePostingEntries`, ledger.ts:664–683): at least two entries; every account in `CHART_OF_ACCOUNTS`; no repeated account in one posting; every amount a positive safe integer.
4. **Balance check** (ledger.ts:176–191): sums debits and credits and throws `TypeError('ledger posting is not balanced: …')` when they differ. Nothing has been written at this point; the function is pure.
5. **Account projection** (ledger.ts:193–213): updates only the accounts named by the entries, with `assertSafeInteger` on the running totals.
6. **Sequence allocation** (ledger.ts:215–248): uses `nextPostingSequence`, reconciles it against the highest existing `POST-######` id, and throws `RangeError` at the safe-integer ceiling.
7. **Append and self-check** (ledger.ts:249–265): builds the immutable posting, returns a new `LedgerState`, and calls `assertLedgerBalanced(next)` on the result.

There is no path that mutates `ledger.accounts` or appends to `ledger.postings` outside this function:

- `debitsCents`/`creditsCents` appear outside ledger.ts only as reads: `src/farmbench/engine/tax.ts` (tax.ts:989) and `src/farmbench/engine/state/invariants.ts` (invariants.ts:1606–1611).
- `postings: [...]` for the ledger is constructed only at ledger.ts:133 (empty) and ledger.ts:261 (append). The other hits are unrelated structures (e.g. flower-cut labour in `src/farmbench/engine/labor.ts`:352).
- `createLedgerState` is called only by the opening scenario (`src/farmbench/engine/scenario.ts`:676), the methodology probe (`src/farmbench/validity/methodology.ts`:33) and the tests.

Live callers are everywhere. A grep of `src/` outside ledger.ts finds `postLedgerEntry` in 384 places including imports; representative call sites:

- `src/farmbench/engine/effects.ts#applyEffects` (effects.ts:127) — the generic settlement effect used by engine passes and tools;
- `src/farmbench/engine/finance-system.ts#createFinanceSystem` (finance-system.ts:83) — the Night composer's inventory-carry posting, one of the ordered Night passes;
- `src/farmbench/tools/registry/finance.ts` (finance.ts:829 refinance, 1076, 2174, 2333, 2549, 2645);
- `src/farmbench/tools/registry/finance-tax.ts` (finance-tax.ts:73 tax prepayment, 265/284/309 return settlement);
- Night passes such as `src/farmbench/engine/finance/obligations-night.ts` and `src/farmbench/engine/finance/transfers-night.ts` (transfers-night.ts:426), both reached from `createFinanceSystem`.

## What works

- Balance is a precondition of every accepted posting, not a post-hoc report.
- The chart, duplicate-account rule and positive-safe-integer rule close the obvious ways to make a posting that nets to zero but moves money (e.g. debit and credit the same account).
- Idempotent settlement keys (`postOnceKeyedLedgerEntry`, ledger.ts:283) and the monotonic posting id are enforced at the same choke point.
- A failed posting cannot leave partial state: the function is pure and the dispatcher only commits `result.state` when the handler returns normally.

## What is broken or missing

**F2 (High) is about classification, not balance.** `postLedgerEntry` throws a plain `TypeError` for both an imbalance and a closed-period refusal. At a tool boundary `classifyToolError` maps any non-FarmBench `TypeError` to `HARNESS_ERROR` with `harness: true` (`src/farmbench/tools/tool-codes.ts#classifyToolError`, tool-codes.ts:1017–1031), the dispatcher records a harness fault (`src/farmbench/runner/dispatcher.ts`, dispatcher.ts:1555–1574), and the provider day ends as `agent_failure/harness_error` (`src/farmbench/providers/session.ts`, session.ts:1358–1359). A well-formed, retriable "you cannot post now" becomes an attempt-invalidating fault.

There is also no tool that accepts raw ledger entries, so an agent cannot intentionally test an unbalanced posting end-to-end; the guarantee is enforced entirely by engine authors and checked by the helper-level tests (stage 6).

**F9 (Low) is a separate hygiene defect in the same module.** `postCappedLiabilityOnce` (ledger.ts:329–365) and `isRepairSettled` (ledger.ts:314–320) are exported helpers with no caller anywhere in `src/` or `tests/`; `lat.md/finance.md` (finance.md:93) still names `postCappedLiabilityOnce` as the once-only capped-liability mechanism, while live callers use `postOnceKeyedLedgerEntry` (ledger.ts:283), e.g. `src/farmbench/tools/registry/machinery-repair.ts`:415. Dead documented surface misleads a reader about how settlement works.

## How to fix

- In ledger.ts (the closed check at 161–168 and the imbalance throw at 187–191), throw `FarmBenchError` with the registered `PERIOD_CLOSED` code (already a known tool code, tool-codes.ts:558) and a `VALIDATION_ERROR`-class code for imbalance instead of `TypeError`, so `classifyToolError` preserves a retriable domain code.
- Alternatively, catch ledger rejections in `invokeToolCore` (dispatcher.ts:1555) and map them to `PERIOD_CLOSED`/`VALIDATION_ERROR` before `classifyToolError` sees them.
- Keep the balance assertion exactly where it is; only the thrown type changes.

## Evidence used

- source-verified: ledger.ts:150–266, 664–683; effects.ts:127; finance-system.ts:83; finance.ts:829; finance-tax.ts:73, 265, 284, 309; transfers-night.ts:426.
- static-chain: tool or Night pass → `postLedgerEntry` → `assertLedgerBalanced` → committed state.
- static-chain: `postLedgerEntry` TypeError → `classifyToolError` → `pushHarnessError` → `runProviderDay` `harness_error`.
- committed-artifact: `lat.md/finance.md` (finance.md:11–15).
