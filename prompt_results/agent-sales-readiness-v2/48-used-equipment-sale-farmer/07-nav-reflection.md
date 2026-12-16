# Stage 7 — NAV reflection

Question: does the removed machine and posted cash change the scored machinery bucket?

## What works

- **source-verified** NAV machinery is the sum of machine `resaleValueCents` (`scoring.ts:775-777`); removing the machine drops that sum, and the cash proceeds raise the cash bucket, so the NAV change is `proceeds - resaleValue`.
- **source-verified** In the holding basis the machine is carried at resale, so a sale at the quote (minus fees) is a small NAV decrease equal to commission + transport (plus any quote/book difference booked to income/loss accounts, which are not NAV assets).
- **source-verified** In the forced basis the machinery haircut is 0.75 (`FORCED_LIQUIDATION_HAIRCUTS.machinery`), so a real sale at ~0.97 of resale minus transport can beat the forced mark for expensive machines and lose for cheap ones (flat 15,000 c transport).

## What is broken

- **source-verified** The gain/loss income/loss accounts are not NAV buckets, so the booked gain does not raise NAV; only cash and the removed resale do. The score therefore ignores the gain it just booked (by design of a NAV score, but worth documenting).

Fix: document that disposal gain/loss is P&L, not NAV, and reconcile the forced machinery mark with the realized auction net.
