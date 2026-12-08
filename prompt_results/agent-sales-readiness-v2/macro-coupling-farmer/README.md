# Macro-coupling farmer - agent sales readiness audit

Lens: beta pass-through from commodity prices into input quotes, with a
hard-coded zero energy leg. Fixed evidence setup: seed 42, current ruleset,
opening scenario "standard diversified farm", horizon 365 days. Runtime is
**not re-probed**.

## Overall verdict

**Partially functional.**

- Technical result: the commodity leg is genuinely live. `MACRO_COUPLING_BETAS`
  holds real betas, `commodityReferenceMovePct` reads the actual corn close
  against its profile base, `macroAdjustedUnitPriceCents` applies it on the purchase
  path, the read tool and machinery fuel pricing.
- Economic result: the energy leg is zero in practice. The readout hard-codes
  `energyMovePct: 0` and every caller omits the `energyMovePct` argument, so the
  published energy betas (0.05-0.6) always multiply zero. Diesel's 0.6 energy
  beta and the energy share of fertilizer/chemical are dead. The coupling also
  does not use the FSA calibrated reference; that is a documentation/authority
  gap (MC-2, corrected to Low), not a pricing break, since the market profile
  base is the price-path equilibrium.

Enhancement pass: original verdict **Partially functional -> enhanced verdict Partially functional** (unchanged). Counts: 3 confirmed, 1 corrected (MC-2 Medium -> Low), 0 invalidated, 0 new findings (see [findings-and-fixes.md](findings-and-fixes.md)).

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
