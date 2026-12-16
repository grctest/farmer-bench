# Stage 1 - Orientation

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/observe.ts:3959-3975`, `src/farmbench/tools/registry/finance.ts:1640-1641`, `src/farmbench/engine/lender.ts#warehouseReceiptKey` (152).

## What works

The observation publishes pledged collateral ids decoded from `collateral_pledge:` markers and the eligible collateral picture from `eligibleCollateralFromState`; the credit/lender tools report the borrowing base, pledge state and payoff/release prerequisites. An agent can see eligible collateral value, what is pledged and which tool releases it before borrowing or selling.

## What is broken

The status row lists the pledge ids but not the per-lot resolved value or the release state (payoff posted vs not), so the agent must re-derive the value.

## Fix

Add `collateralValueCents`, `payoffPosted` and `releaseRecorded` per pledged id to the lender status.
