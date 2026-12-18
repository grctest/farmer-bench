# Stage 1 — Orientation

**Question:** before any posting, do observation tools expose ledger balances and `finance.cashCents`?

**Docs:** `lat.md/tools.md#Observations`, `lat.md/finance.md#Ledger`, `lat.md/state-model.md#Core and extensions`.

## What works

- `get_observation` is the first registered tool (`order: 0`, phase `'*'`) through `src/farmbench/tools/registry/observe.ts#observeToolEntries`, so it is available in every phase and needs no prerequisite domain.
- The observation carries cash twice from the same source: top-level `cashCents` (`src/farmbench/engine/observe.ts#Observation`, line 2680; populated at line 4337) and the finance slice `finance.cashCents`, `finance.debtCents`, `finance.operatingLineCents` and a NAV snapshot (`observe.ts` lines 4391–4402).
- The near-term payable wall ships with the same observation as `cashFlow` (`observe.ts` lines 2792–2798: `payableCents`, `overdueCents`, `runwayDays`, `critical`), computed from the same items as `get_upcoming_obligations` (`lat.md/finance.md#Obligations, tax, and bankruptcy`).
- Ledger balances are reachable through `get_balance_sheet` (`src/farmbench/tools/registry/finance-tax.ts`, lines 443–476, phase `'*'`), which publishes `buildBalanceSheetReport(state.ledger)` plus the full per-account `trialBalance` and the period-close status. `get_cash_flow_statement` (order 27) publishes cash in/out from the same journal.
- The opening state the agent starts from is itself validated: `src/farmbench/engine/facade.ts#createRun` calls `assertStateInvariants(state)` at line 218 before returning the run.

## What is broken or missing

- **The observation does not expose ledger cash.** It exposes only `finance.cashCents`, which is the mirrored counter, not the ledger authority. To check `ledger cash === finance.cashCents` the agent must know to call `get_balance_sheet` and compare its `cash` trial-balance row with the observation by hand. There is no `ledgerCashCents` field, no `reconciled` flag and no alert that points at `get_balance_sheet`.
- The two published cash fields (top-level and `finance.cashCents`) are the same number, so their agreement is not independent evidence of reconciliation.
- No tool publishes the invariant's verdict. `get_insolvency_status` covers the bankruptcy gate, not the cash mirror.

## Evidence

- source-verified: `src/farmbench/engine/observe.ts#Observation` and `#buildObservation` return object; `src/farmbench/tools/registry/finance-tax.ts#financeTaxToolEntries` (`get_balance_sheet`, `get_cash_flow_statement`); `src/farmbench/engine/facade.ts#createRun` line 218.
- static-chain: `get_observation` handler → `buildObservation(state)` → `state.finance.cashCents`; `get_balance_sheet` handler → `trialBalanceCents(state.ledger)` → `accountBalanceCents(ledger, 'cash')`.
