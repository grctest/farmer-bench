# Stage 5 — Margin call

**Question:** does `optionMarginCallCents` raise a real cash debit for a short
position, with `settleOptionPosition` closing it?

## What the source shows

- `src/farmbench/engine/options.ts#optionMarginCallCents` returns 0 for a long or
  closed position, validates `maintenancePct` 0..100, and returns
  `max(0, round(underlying * quantity * maintenancePct / 100) - margin)`.
  `#OPTION_MAINTENANCE_MARGIN_RATE` is 0.2, above the 15–18% posted margin.
- `src/farmbench/engine/market-system.ts#postOptionMarginCalls` runs each Night;
  on a positive due amount it posts a ledger entry debiting `margin` and
  crediting `cash` for the full amount, updates `finance.cashCents`, raises the
  position's `marginCents`, and emits an `OPTION_MARGIN_CALL` notice.
- `settleOptionPosition` closes at expiry/exercise and
  `optionSettlementCashFlowCents` releases the posted margin back to cash.
- The `settle_option` handler refuses a short before expiry
  (`PRECONDITION_FAILED`).

## Verdict

**Works with a gap (F1).** The debit is real and charged once per shortfall, but
`postOptionMarginCalls` never checks available cash and there is no forced
liquidation path for a short option: cash can be driven negative, unlike
futures, which liquidate after a cure window.

## Fix

Check cash before posting; if insufficient, mark the position for forced
settlement (or refuse and open a bankruptcy-visible obligation) rather than
overdrawing. Alternatively cap the call at available cash and record the rest
as a margin-call receivable.

## Evidence

Source-verified: `engine/options.ts#optionMarginCallCents`,
`engine/market-system.ts#postOptionMarginCalls`,
`tools/registry/advanced-systems.ts` (`settle_option`).
