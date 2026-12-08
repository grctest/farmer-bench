# Input bulk-buyer farmer — agentic readiness audit

Narrow strategy: a **procurement timer** whose edge is buying low (macro price
signals, bulk fuel/fertilizer/chemical buys inside caps, full yard tank and input
sheds through shocks). This audit asks whether that purchasing tech tree works
end-to-end through the public tool surface over a 365-day season.

## Overall verdict

**Partially functional.**

Enhancement pass: original verdict -> enhanced verdict: **Partially functional ->
Partially functional** (unchanged). Re-verification kept IB-04 and IB-05, corrected
IB-03 from Medium to Low (the co-op route publishes chemical/fertilizer tiers and
yard fuel has its own tiers), and added NEW-01 (Medium, partial fills can lose a
lower bulk tier). Counts: confirmed 3, corrected 1, invalidated 0, new 1. Runtime
still not re-probed.

- **Technical support: Partially functional.** `refuel` (yard and machine) and
  `order_input` are live and settle through the ledger; supply shocks reach live
  quotes; the bounded inventory-carry charge is wired. The *price-timing* edge is
  weakened by two source-verified gaps: the energy macro leg is never applied, and
  two supplier families publish no bulk discounts.
- **Economic result: Not verifiable.** No fixed-seed 365-day run was re-probed;
  persona profitability is not established.

## Fixed evidence setup

| Item | Value |
| --- | --- |
| Seed | 42 |
| Ruleset | current ruleset |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Runtime | **not re-probed** |

## Stage index

| Stage | Document | Status |
| --- | --- | --- |
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Source-supported |
| 2 | [stage-2-macro-pricing.md](stage-2-macro-pricing.md) | Partial (energy leg dead) |
| 3 | [stage-3-bulk-fuel.md](stage-3-bulk-fuel.md) | Implemented |
| 4 | [stage-4-bulk-inputs.md](stage-4-bulk-inputs.md) | Partial (supplier tier gap) |
| 5 | [stage-5-shocks.md](stage-5-shocks.md) | Implemented |
| 6 | [stage-6-cash-interplay.md](stage-6-cash-interplay.md) | Carry wired; wall gap |
| 7 | [stage-7-profit.md](stage-7-profit.md) | Economic not established |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Evidence classes

Claims are labelled **source-verified**, **committed-artifact**,
**runtime-probed** or **historical**. Nothing here is runtime-probed.
