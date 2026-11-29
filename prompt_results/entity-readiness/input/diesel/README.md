# FarmBench individual-entity audit — `diesel` (input product entity)

**Entity under audit.** The `diesel` fuel product, its pricing helpers, tank bound and per-operation burn; unrelated fuel products are in scope only where tier or shock logic depends on them.

**Re-run basis.** Every claim was re-derived from current `src/` on this re-run (2026-11-28). No `bun test`, check chain, dispatcher probe or live provider was run.

## Bottom line

- **Overall: Partially functional.** Catalog-derived pricing, bulk tiers, delivery fee, one-time prepaid posting, unique inventory lot, capacity guard, 5 L burn reserve and shock expiry are all source-live. Two helper-level drifts remain: `fuelDeliveryCostCents` accepts an optional caller-supplied per-litre price with no floor check, and `refuelTank` clamps rather than rejects overfill (the handler supplies the TANK_FULL guard).
- **Technical support: source-supported** for the core loop; economics not verifiable.
- **Economic results: not verifiable (source-only).**

## Persona / evidence policy

Fixed seed **1001** (analytical frame), ruleset `standard`, canonical opening with a machine and yard tank, horizon 365 days; no assumption that seed 1 profitability proves the entity. Labels: **source-verified**, **committed-artifact** (dated reference only), **runtime-probed** (none — no operator authorization), **historical** (prior reports). No runtime success claimed.

**Catalog (source-verified):** `fuel.json` `diesel` = 120¢/L, `price_index: diesel`, `quote_adjustments` yard-delivery-fee 15¢/L and elevator-pump-surcharge 20¢/L.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Catalog identity | [stage-01-catalog-identity.md](stage-01-catalog-identity.md) | catalog price + quote adjustments, no caller price |
| 2 Delivery pricing | [stage-02-delivery-pricing.md](stage-02-delivery-pricing.md) | tiers + fee; optional price arg no floor |
| 3 Tank bound | [stage-03-tank-bound.md](stage-03-tank-bound.md) | handler fails closed; helper clamps |
| 4 Burn authority | [stage-04-burn-authority.md](stage-04-burn-authority.md) | catalog per-hour rate, 5 L reserve live |
| 5 Shock behaviour | [stage-05-shock-behaviour.md](stage-05-shock-behaviour.md) | active-only shock pricing + expiry |

- [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
