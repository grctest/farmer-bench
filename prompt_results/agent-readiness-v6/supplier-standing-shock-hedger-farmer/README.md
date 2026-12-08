# Supplier-standing shock-hedger farmer audit

Narrow strategy: manage input-supplier standing through rationing shocks, clear supplier holds, and substitute scarce inputs without inflating quantity or price.

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current ruleset**
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed** (no public-dispatcher probe authorized)

## Overall verdict

**Partially functional.**

Technical result: supplier standing is persisted and priced, shock rationing and shock pricing are live, and hold/clear actions exist. The substitution seam is not a real product substitution: it raises the deliverable quantity of the scarce product by a fixed recovery share without consuming any alternate product or posting its price. The input quote also remains a category-cap readout rather than an order-specific fill.

Economic result: **not verifiable from source alone.** No fixed-seed 365-day run was probed. A substitution that inflates scarce-input quantity would make any observed profitability suspect.

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially
functional** (unchanged). Re-verified against current source: 2 findings
confirmed, 0 corrected, 0 invalidated, 1 new (`NEW-01` `substituteUsed` can be
true without an actual substitution). Runtime remains **not re-probed**.

## Index

- [stage-1-standing.md](stage-1-standing.md)
- [stage-2-shock.md](stage-2-shock.md)
- [stage-3-hold.md](stage-3-hold.md)
- [stage-4-substitution.md](stage-4-substitution.md)
- [stage-5-expiry.md](stage-5-expiry.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Evidence classes

Claims are labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No runtime-probed claim is made.
