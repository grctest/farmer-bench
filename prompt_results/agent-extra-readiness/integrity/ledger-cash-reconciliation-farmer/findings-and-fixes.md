# Findings and fixes — ledger-cash reconciliation farmer

Severity order: Medium → Low. The previously reported tool-commit equality gap is fixed and runtime-probed.

Evidence labels: **source-verified** = direct file/symbol read plus live-caller chain on current source; **runtime-probed** = fixed-seed `--seed 1` probe executed this session (see `evidence/probe-log.md`); **committed-artifact** = design contract from committed `lat.md`/`README.md`/source definitions.

---

## L1 — Medium: postLedgerEntry does not assert ledger balance

**File/symbol:** `src/farmbench/engine/ledger.ts#assertLedgerBalanced:223`; `#postLedgerEntry:141-199` (checks at `:162-186`)

**Live-caller chain:** Live callers of `assertLedgerBalanced`: `state/invariants.ts#assertLedger:1002`, `runner/scripted.ts:1350`, public barrels. `postLedgerEntry` checks per-posting balance/safe integers but never calls it.

**Evidence:** source-verified (complete caller inventory).

**Impact:** "Reconciled after every posting" is achieved by handler discipline; a handler that updates `finance.cashCents` inconsistently survives until a hub-bearing boundary.

**Fix:** Call `assertLedgerBalanced(ledger)` at the end of `postLedgerEntry` and have handlers compute `finance.cashCents` from `accountBalanceCents(ledger,'cash')` uniformly (notably `field-work.ts:881`).

---

## L2 — Medium: receivables outside hub reconciliation

**File/symbol:** `src/farmbench/engine/state/invariants.ts#assertLedger:1001-1009`; `src/farmbench/engine/ledger.ts:62` (CHART_OF_ACCOUNTS includes `receivables`)

**Live-caller chain:** `assertStateInvariants:147 → assertLedger:1001-1009` checks `cash` and `term_loan` only; no delegate compares `accountBalanceCents(ledger,'receivables')` with the sum of deferred-pay `receivableCents` (checked in isolation at `invariants.ts:1444-1522`).

**Evidence:** source-verified.

**Impact:** A receivable posted to the ledger but unmatched by contract state passes the hub.

**Fix:** Extend `assertLedger` with `accountBalanceCents(state.ledger,'receivables') === sum(deferred_pay contract.receivableCents)` and add a seed-1 probe checking equality immediately after posting and after Night.

---

## L3 — Low: hub check skipped when state identity is unchanged

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore:1511-1528`

**Live-caller chain:** `if (nextState !== session.run.state) assertStateInvariants(nextState)`; in-place mutations returning the same reference escape the equality check.

**Evidence:** source-verified.

**Impact:** A future in-place-mutating handler could commit an unreconciled finance state for a phase.

**Fix:** Validate unconditionally for mutating tools and add an in-place-handler regression.

---

## Now-fixed / verified-passing (not open findings)

- **Stale F1 (tool commits bypass cash equality) — fixed:** `dispatcher.ts:1511-1527` rejects mismatched state; runtime-probed (1-cent mismatch → INVARIANT_VIOLATION).
- **Pass — authoritative sum:** `accountBalanceCents` is used by `assertLedger:1003` and across settlement handlers.
- **Pass — Night reconciliation:** `facade.ts:303-309` + `tick.ts:103` + `snapshot-storage.ts:344` enforce at boundaries.
- **Stale probe artifacts removed:** old `evidence/` and `probes/` replaced with a current probe log.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| L1 | Medium | postLedgerEntry never calls assertLedgerBalanced |
| L2 | Medium | Receivables not reconciled with deferred-pay contracts |
| L3 | Low | Hub skipped when state identity unchanged |
