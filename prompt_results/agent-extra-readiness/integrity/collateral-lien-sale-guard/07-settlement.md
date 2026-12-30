# 07 — Settlement

## What the docs promise

`lat.md/finance.md#Lender covenants and collateral` and `lat.md/finance.md#Ledger`: any waiver fee or rate step-up is posted to the ledger and changes cash through a balanced double-entry journal. The docs also claim `LIEN_LOCK_MODE` stays `memo_only` because the memo governs default-settlement liens that have no pledge writer, while pledged collateral is refused at the tool layer.

## Live implementation

- Waiver fee: `checkLenderCovenants` (`src/farmbench/engine/lender.ts:1270`) calls `postLedgerEntry` with debit `professional_fees` / credit `cash`, then syncs `finance.cashCents` from `accountBalanceCents(ledger, 'cash')` (`lender.ts:1284`).
- `postLedgerEntry` (`src/farmbench/engine/ledger.ts:150`) validates the entries are balanced before appending.
- Rate step-up: persisted in `programsState.funds.lender_spread_step_up_pts`, read by `operatingLineRateBps` (`src/farmbench/engine/finance/lending-night.ts:75-97`), which drives `interestAccrualNight` (`lending-night.ts:100`).
- `get_lender_status` exposes `persistedSpreadPts`, `rateBps`, `nextCovenantCheckDay: 306` and `pledgedCollateral` per lien.

## What the probe observed

- The waiver-fee posting is a real balanced entry (`POST-000002`, 25,000 c on each side); `finance.cashCents` and ledger `cash` both read 9975000; `accountBalanceCents(ledger, 'professional_fees')` is 25000.
- `assertLedgerBalanced` passed after the day-306 check and after the day-314 default.
- No cash moved on the day-307 re-check (idempotent within the cure window).
- `operatingLineRateBps` returned 875 bps both before and after the breach: the step-up is recorded and consumed, but the calibrated band caps the rate on this baseline, so there is no observable interest change.

## Gap recorded

- `LIEN_LOCK_MODE = 'memo_only'` and `describeLienLock()` (`src/farmbench/engine/transaction-friction.ts:362-379`) have no runtime caller (only `tests/unit/engine/storage-transaction-depth.test.ts` reads them). No default-settlement path writes a lien memo anywhere in `src/` (`grep 'lien'` over `finance.ts`, `ledger.ts`, `market-sale-paths.ts`, `settlement-guard.ts` returns none). The memo-only branch the docs describe does not exist; the only enforcement is the hard block. See F2.
