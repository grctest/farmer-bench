# Macro-coupling farmer - agent sales readiness audit

Lens: beta pass-through from commodity prices into input quotes, with a
hard-coded zero energy leg. Fixed evidence setup: seed 1 (`--seed 1`), current
ruleset, standard opening scenario, horizon 365 days. Runtime is **not
re-probed**; every claim is source-verified against the current tree.

## Overall verdict

**Partially functional.**

- Technical result: the commodity leg is genuinely live end-to-end.
  `MACRO_COUPLING_BETAS` publishes real betas, `commodityReferenceMovePct`
  reads the live corn close against its profile base, and
  `macroAdjustedUnitPriceCents` is applied on the purchase path
  (`order_input`), the read path (`get_input_market`) and the diesel quote used
  by work orders, refuelling and observation. The adjusted unit price settles
  into cash at order time (prepaid expense debit, cash credit) and into the
  delivered inventory lot, so the coupling is not cosmetic.
- Economic result: the energy leg is inert. `macroCouplingReadout` returns a
  literal `energyMovePct: 0` and every caller omits the fourth argument, so the
  published energy betas (diesel 0.6, fertilizer 0.25, chemical 0.15, feed
  0.05) always multiply zero. The commodity benchmark is corn for every index,
  and the "commodity move" is measured against the profile base rather than
  the seasonal target that actually generates the close, so deterministic
  seasonality is folded into input prices as if it were market news. The FSA
  calibrated reference price is never part of the coupling.

Counts: Critical 0, High 1, Medium 2, Low 2 (see
[findings-and-fixes.md](findings-and-fixes.md)).

## Files

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-beta-table.md](stage-2-beta-table.md)
- [stage-3-reference-move.md](stage-3-reference-move.md)
- [stage-4-adjusted-quote.md](stage-4-adjusted-quote.md)
- [stage-5-calibration.md](stage-5-calibration.md)
- [stage-6-live-wiring.md](stage-6-live-wiring.md)
- [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)
- [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
