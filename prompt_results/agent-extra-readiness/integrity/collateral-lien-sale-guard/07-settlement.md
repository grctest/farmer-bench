# Stage 7 — Settlement

Question: confirm any waiver fee or rate step-up is posted to the ledger and changes cash.

## What works

- The waiver fee is a balanced posting through `src/farmbench/engine/ledger.ts#postLedgerEntry` with cash re-derived from `accountBalanceCents` - a real cash change (source-verified).
- The spread step-up persists in `programsState.funds['lender_spread_step_up_pts']` and is cleared when a later Night finds no breaches (`checkLenderCovenants` zero-breach branch), so it is a live rate modifier rather than a notice.
- The hub reconciles cash against the ledger at every commit.

## What is broken or missing

- Nothing; the remedy is cash-moving and persisted.

## Evidence

- Source-verified: `lender.ts` lines 1090–1150; `ledger.ts#postLedgerEntry`.
