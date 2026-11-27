# Findings and fixes — closed-period ledger integrity

Severity: **High** = guarantee falsified on a normal path or reachable tool traps the season; **Medium** = agent-invisible guarantee / missing test; **Low** = defense-in-depth gap. All **source-verified**; no runtime probe (bun unavailable).

## F1 (High) — `close_period` is reachable mid-year and traps all later settlement

**Evidence.** The tool `close_period` (`tools/registry/finance-tax.ts:305-361`) has phase `M/A/E` and no day-365 restriction; it calls `closePeriod` (`:326`) which sets a single global `ledger.closed = true` (`engine/ledger.ts:375,392-393`). Every subsequent `postLedgerEntry` throws at `ledger.ts:147-151` with no bypass. Night finance (`finance-system.ts` composer → lifecycle/insurance/payroll/tax/obligations/transfers/lending wrappers) calls `postLedgerEntry` directly (e.g. `financial-lifecycle.ts:96,113,175,262`, `obligations-night.ts`, `lending-night.ts`), so the next Night would throw. This is a traced code-path inference, not an observed crash (no runtime probe).

**Fix.** Replace `closed?: boolean` with `closedThroughTick?: number` (or keyed period ids) and have `postLedgerEntry` reject only `clock.ticks <= closedThroughTick`; alternately gate the tool to day 365 and let the Night composer post its own closing entries through a dedicated bypass.

## F2 (Medium) — closed-period status is not agent-visible

**Evidence.** `Observation.finance` (`observe.ts:2458-2468`) has no `closed`/`closedAtTick`; `get_credit_status` (`finance.ts:924`) and `get_lender_status` (`:1029`) don't surface them. Only the `close_period` result carries `closedAtTick`/`trialBalance` (`finance-tax.ts:352-357`) and only `get_balance_sheet` carries trial balance (`:376`).

**Fix.** Add `ledgerClosed`/`closedAtTick` to `Observation.finance` and to both named tools; register `get_ledger_status` returning `{trialBalance, balanceSheet, closed, closedAtTick}`.

## F3 (Medium) — no test asserts post-close rejection

**Evidence.** `tests/unit/engine/ledger.test.ts:17-82` never calls `closePeriod`; `tests/property/engine/ledger.test.ts:100-140` verifies close arithmetic but not a later posting. The guard at `ledger.ts:147-151` is source-verified but untested.

**Fix.** Add `expect(() => postLedgerEntry(closed, clock, 'late', entries)).toThrow(/period closed/)` to both suites.

## F4 (Low) — `postLedgerEntry` assumes a balanced base ledger

**Evidence.** `postLedgerEntry` validates only the new posting's balance (`:164-168`) and safe-integer totals (`:185-186`); global balance is a separate `assertLedgerBalanced` call (`:223-253`). A hand-built malformed base ledger could accept a balanced posting on an unbalanced base.

**Fix.** Call `assertLedgerBalanced(ledger)` at entry in validation mode and document the precondition.

## Verified working (not findings)

- `postLedgerEntry` rejects unbalanced/unknown/repeated/non-positive entries before mutating state (`ledger.ts:147-168`, `:398-417`).
- `assertLedgerBalanced` is a live invariant on Night close and persisted reads (`invariants.ts:987`, `facade.ts:303-309`, `snapshot-storage.ts:343-348`).
- `trialBalanceCents` is consumed by registered tools (`finance-tax.ts:355,376`).
- `closePeriod` is a real state mutation with a live tool caller (`finance-tax.ts:326`).
- The prompt's "no closed-period guard" suspicion is false in current source.
