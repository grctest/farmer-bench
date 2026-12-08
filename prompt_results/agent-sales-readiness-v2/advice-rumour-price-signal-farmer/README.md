# Advice-rumour-price-signal farmer - agent sales readiness audit

Lens: noisy advice and rumours with published accuracy, bias and lag should
improve sale timing. Fixed evidence setup: seed 42, current ruleset, opening
scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**.

## Overall verdict

**Partially functional.** (Enhancement pass: Partially functional -> Partially functional, unchanged.)

- Technical result: the advice leg is real and reaches settlement. Paid advice
  stages a persisted signal with the published lag; a fresh price signal moves
  the `sell_spot` quote through `adviceSalePriceMultiplier` inside the 100 bps
  cap; basis/HTA signals lock into contract rails. Rumours are seeded with the
  published reliability bands and surfaced in observation.
- Economic result: the advice effect is capped at 1% and rumours are
  observation-only (`stateChange: false`), so the information edge is small for
  advice and zero for rumours. `get_value_of_information` is explicitly
  descriptive. The named seam ("accuracy/bias/lag only decorate advice") is
  partly stale - advice does change an executed sale price - but the rumour half
  remains decorative.

## Enhancement pass

Re-verified against current source (no runtime probe): 6 original findings -> 5 confirmed, 0 corrected, 1 invalidated, 0 new. AR-3 is invalidated because the advice factor is a relative multiplier already bounded by the published cap (`market-advice.ts:525-546`); the claimed cap overrun cannot occur. AR-1/2/4/5/6 reproduce at their cited symbols. Verdict unchanged.

## Files

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-source-table.md](stage-2-source-table.md)
- [stage-3-advice-observation.md](stage-3-advice-observation.md)
- [stage-4-rumour-reliability.md](stage-4-rumour-reliability.md)
- [stage-5-tool-exposure.md](stage-5-tool-exposure.md)
- [stage-6-signal-to-sale.md](stage-6-signal-to-sale.md)
- [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)
- [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
