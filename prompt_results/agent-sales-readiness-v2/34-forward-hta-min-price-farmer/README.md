# 34 — Forward HTA min-price farmer

Lens: four contract variants settle at locked, spot, spread or floor price with moisture gates and shortfall buybacks.

## Overall verdict

**Partially functional.**

- **Technical result:** signing persists each variant (`pricingVariant`), `price_hta` locks an HTA once, settlement dispatches locked/spot/spread/floor correctly, moisture shrink and drying are applied, and shortfalls post a real buyback payable that is then settled to cash.
- **Economic result:** the settlement price is persisted contract truth, not a caller label. However, two published fee bands (HTA lock, basis lock) are displayed and used in advice but never charged, and the deferred-pay storage fee helper has no caller.

No runtime probe was run (audit brief). See [[verification]].

## Evidence setup

Seed 42 (audit brief), current ruleset, "standard diversified farm", 365 days. Nothing executed.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation, 2 Signing | [stage-1-2-orientation-and-signing.md](stage-1-2-orientation-and-signing.md) |
| 3 Fees, 4 Variant pricing | [stage-3-4-fees-and-variant-pricing.md](stage-3-4-fees-and-variant-pricing.md) |
| 5 Moisture gates, 6 Settlement, 7 Shortfall | [stage-5-6-7-moisture-settlement-shortfall.md](stage-5-6-7-moisture-settlement-shortfall.md) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
Verification: [verification.md](verification.md)
