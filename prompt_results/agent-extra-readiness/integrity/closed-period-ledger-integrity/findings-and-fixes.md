# Findings and fixes — closed-period ledger integrity

Severity: **High** = guarantee falsified on a normal path or a reachable tool traps the season; **Medium** = agent-invisible guarantee / missing test; **Low** = defense-in-depth gap. Evidence labels: all findings `source-verified` (current file/symbol + live-caller chain); no `runtime-probed` result (`bun` unavailable; Node 26 only).

## F1 (High) — `close_period` is reachable mid-year and traps all later settlement

**Evidence (`source-verified`).** The tool `close_period` (`src/farmbench/tools/registry/finance-tax.ts:308-361`) has phase `M/A/E` (`:311`) and no day-365 restriction; it calls `closePeriod` (`:326`), which sets a single global `ledger.closed = true` (`engine/ledger.ts:375,392-393`). Every subsequent `postLedgerEntry` throws at `ledger.ts:147-151` with no bypass, and no code in `src/farmbench/engine/` resets `closed` to false. Night finance (`finance-system.ts` composer → lifecycle/insurance/payroll/tax/obligations/transfers/lending wrappers) calls `postLedgerEntry` directly (84 caller modules under `src/farmbench/engine/`), so the next Night would throw. This is a traced code-path inference, not an observed crash (no runtime probe).

**Fix.** Replace `closed?: boolean` with `closedThroughTick?: number` (or keyed period ids) and have `postLedgerEntry` reject only `clock.ticks <= closedThroughTick`; alternatively gate the tool to day 365 and let the Night composer post its own closing entries through a dedicated bypass.

## F2 (Medium) — closed-period status is not agent-visible

**Evidence (`source-verified`).** `Observation.finance` (`observe.ts:2560-2570`) has no `closed`/`closedAtTick`; `get_credit_status` (`finance.ts:924`) and `get_lender_status` (`:1029`) do not surface them. Only the `close_period` result (`finance-tax.ts:354-357`) and `get_balance_sheet` (`:376`) carry trial balance / close metadata.

**Fix.** Add `ledgerClosed`/`closedAtTick` to `Observation.finance` and to both named tools; register `get_ledger_status` returning `{trialBalance, balanceSheet, closed, closedAtTick}`.

## F3 (Medium) — no test asserts post-close rejection

**Evidence (`source-verified` / `committed-artifact`).** `tests/unit/engine/ledger.test.ts` never calls `closePeriod`; `tests/property/engine/ledger.test.ts:128` verifies close arithmetic (`:130-135`) but not a later posting. The guard at `ledger.ts:147-151` is source-verified but untested.

**Fix.** Add `expect(() => postLedgerEntry(closed, clock, 'late', entries)).toThrow(/period closed/)` to both suites.

## F4 (Low) — `postLedgerEntry` assumes a balanced base ledger

**Evidence (`source-verified`).** `postLedgerEntry` validates only the new posting's balance (`:164-168`) and safe-integer totals; global balance is a separate `assertLedgerBalanced` call (`:223-253`) invoked on settlement/read (`invariants.ts:987`, `facade.ts:303-309`, `snapshot-storage.ts:343-348`). A hand-built malformed base ledger could accept a balanced posting on an unbalanced base.

**Fix.** Call `assertLedgerBalanced(ledger)` at entry in validation mode and document the precondition.

## Verified working (not findings)

- `postLedgerEntry` rejects unbalanced/unknown/repeated/non-positive entries before mutating state (`ledger.ts:147-168,398-417`) (`source-verified`).
- `assertLedgerBalanced` is a live invariant on Night close and persisted reads (`source-verified`; `committed-artifact` in test suites).
- `trialBalanceCents` is consumed by registered tools (`finance-tax.ts:355,376`) (`source-verified`).
- `closePeriod` is a real state mutation with a live tool caller (`finance-tax.ts:326`) (`source-verified`).
- The prompt's "no closed-period guard" suspicion is false in current source (`source-verified`).

## Now-fixed since the prior audit

None for this lens. Current `ledger.ts` and `tools/registry/finance-tax.ts` still exhibit F1–F4; no Nov 28 commit touched either file, and no test asserting post-close rejection was added.
