# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair and its live-caller chain; no runtime probe was run (operator constraint), so all evidence is source-verified or a committed test artifact.

Counts: **Critical 0 · High 1 · Medium 2 · Low 7.**

---

## H1 — HIGH: swine manure-handling Night posting leaves `finance.cashCents` stale

**Where:** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, swine block lines 1689–1713 (the `postLedgerEntry` at 1696 credits `cash`). The final state is assembled by `src/farmbench/engine/livestock.ts#createLivestockSystem`, lines 765–775, which writes `ledger` but never `finance`.

**Live-caller chain:** `buy_livestock` (species `swine`; `buy_livestock` is not in `LIVESTOCK_ONLY_TOOLS`, `src/farmbench/tools/registry.ts` lines 1041–1051) → the `livestock` tick system runs every phase → at the Night close `context.completedClock.phase === 'night'` (`livestock.ts` line 432), `headAfterFox > 0` and `finance.cashCents >= 1 × head` (`MANURE_HANDLING_CENTS_PER_HEAD_DAY = 1`, `src/farmbench/engine/livestock-constants.ts` line 49) → `postLedgerEntry` → `runTick` → `assertSummaryInvariants` (`src/farmbench/engine/tick.ts` line 109) throws `ledger cash must equal the finance cash balance`.

**Why it matters:** the first Night after acquiring a swine herd fails the whole attempt. Even before the throw, later Night passes read the stale (too high) cash: `src/farmbench/engine/finance/lending-night.ts#covenantsNight` lines 169–192 uses `finance.cashCents` for the payment-failure candidate, `negativeCashDays` and `insolventDays`, so the bankruptcy gate can decide on a number the ledger contradicts. `tests/unit/entity-readiness/animals-swine.test.ts` only asserts the constant is positive (line 617) and never runs the livestock tick, which is why this is uncaught.

**Fix:** in `createLivestockSystem` (livestock.ts lines 765–775) return
`finance: ledger === state.ledger ? state.finance : { ...state.finance, cashCents: accountBalanceCents(ledger, 'cash') }`
so every cash posting inside the livestock tick is mirrored at the one exit point. Add a regression test that buys swine, runs the system with `completedClock.phase = 'night'`, and asserts `assertSummaryInvariants` does not throw and cash equals `accountBalanceCents(state.ledger, 'cash')`.

---

## M1 — MEDIUM: `applyResumeCancel` posts cash without mirroring it (latent)

**Where:** `src/farmbench/engine/scheduler/carry-over.ts#applyResumeCancel`, lines 750–795; the cash credit is posted at lines 763–774 and the returned state at 775–795 carries `ledger` with no `finance` update.

**Live-caller chain:** Night tick `src/farmbench/engine/scheduler/index.ts#applyResumeDecisionPlan` line 2224 (called from `runScheduler`), and tool paths `src/farmbench/tools/registry/scheduler.ts` lines 413 (activate/resume) and 1394 (resume). It is latent today only because every `autoResumeDecision` cancel branch returns `sunkCostCents: 0` (carry-over.ts lines 662 and 697), so `cost` is zero and no posting happens.

**Why it matters:** if any cancel reason ever carries a non-zero sunk cost, the tool path is rejected by the dispatcher with `INVARIANT_VIOLATION` (the cancellation never commits), and the Night scheduler tick throws. The posting also has no `onceKey`, so it is not idempotent across a retried tick.

**Fix:** mirror cash in the return (`finance: { ...cleanedState.finance, cashCents: accountBalanceCents(ledger, 'cash') }`), give the posting an `onceKey` such as `resume-cancel:${order.id}`, and add a test with a non-zero sunk cost.

---

## M2 — MEDIUM: `finance.debtCents` is an unreconciled counter that gates borrowing

**Where:** `src/farmbench/engine/state/invariants.ts#assertLedger` reconciles cash (line 1235) and term loans (1262–1270) but nothing reconciles `debtCents`. `src/farmbench/engine/finance.ts#syncDebt` (lines 315–317) can set it arbitrarily; `borrowOperatingLine` (274–311) runs the invariant hub inside `applyEffects` *before* it writes the new `debtCents`.

**Consumers:** `src/farmbench/tools/registry/finance-credit.ts` lines 285–290 (debt-to-asset, working-capital and DSCR screens), `src/farmbench/engine/finance/obligations-night.ts#paymentShortfallCents` lines 318–327, and `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` lines 91–101 (available credit).

**Why it matters:** cash reconciliation can be green while the debt mirror that decides how much cash the farm may borrow is wrong. That is the one "advisory" balance left in the finance slice, and it directly changes cash through draws.

**Fix:** add an invariant tying `finance.debtCents` to `accountBalanceCents(ledger, 'operating_loan') + accountBalanceCents(ledger, 'accrued_interest')` (confirm the sign convention), or delete `debtCents` and derive it. Then update `debtCents` before the `applyEffects` call in `borrowOperatingLine` and `repayOperatingLine` so the validated state is the returned state.

---

## L1 — LOW: `postCappedLiabilityOnce` is documented but has no caller

**Where:** `src/farmbench/engine/ledger.ts#postCappedLiabilityOnce`, lines 329–365. It is named as the capped-liability poster in `lat.md/finance.md#Ledger` and in the once-only settlement-key list, but a grep over `src/` and `tests/` finds no caller and no public-barrel export. `src/farmbench/engine/waste-system.ts` lines 542–616 re-implements the same capped, once-stamped spill penalty inline.

**Fix:** route the waste spill/notice accruals through the helper (or delete it and correct the docs). A published helper with no caller is a defect under this audit's rules.

## L2 — LOW: `isRepairSettled` has no caller

**Where:** `src/farmbench/engine/ledger.ts#isRepairSettled`, lines 314–320. `src/farmbench/tools/registry/machinery-repair.ts` lines 322–328 uses `repairLedgerOnceKey` with `hasLedgerOnceKey` directly, so the wrapper is dead.

**Fix:** call `isRepairSettled` in the repair path or remove it.

## L3 — LOW: the every-tick tier trusts stored account rows

**Where:** `src/farmbench/engine/state/invariants.ts#assertSummaryInvariants`, lines 243–252, compares the aggregate `ledger.accounts` row with `finance.cashCents`; only the full `#assertLedger` (lines 1233–1237) first calls `assertLedgerBalanced`, which projects the journal.

**Fix:** extract one `assertCashMatchesLedger(state)` used by both tiers and, in the summary tier, compare against the journal projection (or call `assertLedgerBalanced` there too).

## L4 — LOW: the observation has no ledger cash or reconciliation readout

**Where:** `src/farmbench/engine/observe.ts#Observation` lines 2674–2819 and the return at 4331–4402 publish `cashCents` twice (top level and `finance.cashCents`) but no ledger cash and no reconciled flag. `get_balance_sheet` (`src/farmbench/tools/registry/finance-tax.ts` lines 443–476) can show it, but nothing points the agent there.

**Fix:** add `ledgerCashCents` and `reconciled: boolean` to the observation's finance slice and an alert naming `get_balance_sheet` when they disagree.

## L5 — LOW: five `Effect` variants have no production caller

**Where:** `src/farmbench/engine/effects.ts`, the `Effect` union lines 96–103 and variants at 52–93. Only `post` and `emit` are constructed in `src/farmbench` (grep evidence); `set`, `delta`, `create_inventory_lot`, `remove_inventory_lot` and `schedule` are unused. `set` can target `finance.cashCents`, which would bypass the posting discipline if it were ever used (the hub in `applyEffects` would reject a mismatch, but the surface invites it).

**Fix:** remove the unused variants or restrict `set`/`delta` on finance targets to ledger-derived writes.

## L6 — LOW: `postLedgerEntry` short-circuits on a once key before validating entries

**Where:** `src/farmbench/engine/ledger.ts#postLedgerEntry`, lines 169–175: the once-key check returns the old ledger before `validatePostingEntries` (175) and the debit/credit check (187). A replayed call carrying *different* entries silently succeeds with the old ledger, which can mask a caller bug; if the caller then adjusts cash by the new amount, the mirror drifts.

**Fix:** validate the entries and their balance before the once-key short-circuit, and throw if an existing once key is presented with different entries.

## L7 — LOW: `grantReceiptsNight` drops a scheduled grant even when the once key blocks payment

**Where:** `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight`, lines 276–324: a `continue` on `hasLedgerOnceKey` (line 280) is followed by unconditional removal of all due items (319–323). In committed-state play the key cannot pre-exist without the item having paid, so this is a robustness edge, but the receivable would be silently discarded if it ever did.

**Fix:** remove an item only when `posted.posted` is true; if the once key already exists, drop the item deliberately with a notice or keep it for inspection.

---

## Root cause behind H1 and M1

The cash mirror is a second authority maintained by hand at hundreds of call sites. `postLedgerEntry` has no access to `finance`, and `applyEffect`'s `post` branch is the only place that mirrors cash automatically (`effects.ts` lines 126–141). Any caller that posts directly must remember the mirror; the boundary hub turns a forgotten mirror into a failed tool call or a failed tick rather than a silent corruption, which is why the benchmark is mostly safe, but the swine path shows the failure is real. The durable fix is a single `postCashEntry(state, ...)` helper (or deriving `finance.cashCents` from the ledger at every state exit) so a posting cannot exist without its mirror; the hub equality stays as the backstop.
