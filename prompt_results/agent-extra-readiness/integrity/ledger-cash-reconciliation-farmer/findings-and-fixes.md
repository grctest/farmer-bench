# Findings and fixes — ledger-cash reconciliation farmer

Severity order: High → Medium. Every finding cites a file/symbol pair with a live-caller chain or a seed-1 probe I actually ran (commands in [README.md](README.md)).

---

## F1 — High: tool commits are not cash-reconciliation gates

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore:915-1034,1508,1560` (no `assertStateInvariants` call); `src/farmbench/engine/state/invariants.ts#assertLedger:986-1000` (cash equality); `src/farmbench/engine/state/invariants.ts:104` (hub).

**Live-caller chain:** `invokeTool → invokeToolCore:1218 (arg validation only) → tool.invoke → result.state → session.run:1560`. The reconciliation chain exists only on `tick.ts:103` / `effects.ts:115` / `facade.ts:307` / `snapshot-storage.ts:344`.

**Probe (`probe-hub-committed.ts`, seed 1):** state with `finance.cashCents = ledger cash + 1` → `createSession OK`, `get_machinery_status OK`, `soil_test OK` (mismatch committed), `end_phase THREW: ledger cash must equal the finance cash balance`.

**Impact:** an agent can observe `OK` and act for a phase on a finance state whose ledger does not reconcile.

**Fix:** validate `nextState` with `assertStateInvariants` in `invokeToolCore` before `session.run = nextRun` and return a typed `INVARIANT_VIOLATION` envelope on failure; add a seed-1 dispatcher test asserting a cash-mismatch tool result is rejected without commit.

---

## F2 — Medium: `assertLedgerBalanced` is not invoked at posting time

**File/symbol:** `src/farmbench/engine/ledger.ts#assertLedgerBalanced:223`; live callers are only `state/invariants.ts#assertLedger:987` and `runner/scripted.ts:1350`. `src/farmbench/engine/ledger.ts#postLedgerEntry:141-199` checks per-posting balance and safe integers (`:162-172,185-186`) but never calls `assertLedgerBalanced`.

**Live-caller chain:** `tool.invoke → postLedgerEntry → new ledger state → (no balance assertion) → session.run`. Probe postings (`soil_test`, `buy_machine`) happened to keep accounts consistent, but nothing at the posting boundary proves it.

**Impact:** "reconciled after every posting" is achieved by handler discipline, not by an enforced check; a handler that updates `finance.cashCents` inconsistently survives until a hub-bearing boundary.

**Fix:** call `assertLedgerBalanced(ledger)` at the end of `postLedgerEntry` before returning, and have handlers compute `finance.cashCents` from `accountBalanceCents(ledger,'cash')` uniformly (rather than direct decrement in some handlers).

---

## F3 — Medium: receivables are outside the hub's reconciliation

**File/symbol:** `src/farmbench/engine/state/invariants.ts#assertLedger:986-1000` (checks `cash` and `term_loan` only); `CHART_OF_ACCOUNTS` includes `receivables` (`ledger.ts:62`); deferred-pay contract fields are checked in isolation at `invariants.ts:1444-1522`.

**Live-caller chain:** `assertStateInvariants:147 → assertLedger:987-999`; no delegate compares `accountBalanceCents(ledger,'receivables')` with `sum(marketingContracts[].receivableCents for deferred_pay)`.

**Impact:** the suspected seam — receivables/deferred pay reconciling only at Night (or not at all) — is real: a receivable posted to the ledger but unmatched in contract state passes the hub. I did not run a deferred-pay dispatcher probe, so this finding is source-verified only.

**Fix:** extend `assertLedger` with `accountBalanceCents(state.ledger,'receivables') === sum(deferred_pay contract.receivableCents)` and add a seed-1 probe that posts a deferred sale and checks equality immediately and after Night settlement.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Tool commits bypass the cash-equality check; mismatch survived `soil_test` until Night |
| F2 | Medium | `postLedgerEntry` never calls `assertLedgerBalanced`; only hub/verify-run do |
| F3 | Medium | Receivables ledger balance is never compared with deferred-pay contract balances |
