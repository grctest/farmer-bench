# 29 - Spot-sale anti-mint farmer

**Entity:** the caller-safe spot-sale loop: an agent lists a held lot, reads the live buyer bid, calls `sell_spot` with identifiers/quantity only, and reconciles cash to the engine quote minus friction.

**Lens:** caller-supplied prices are rejected and the engine quote rules, so no path may mint cash.

## Verdict

- **Overall: Fully functional.**
- **Technical result:** the anti-mint loop is exposed, reachable and settled from engine state. `sell_spot` is registered, caller price aliases are rejected, the engine quote is authoritative, the 2x anti-mint cap and lot-value floor hold, friction is posted to the ledger, and livestock product sales reject price aliases too.
- **Economic result:** proceeds are engine-quoted; no cash-mint path was found by source reading. A full 365-day run was **not re-probed** (fixed evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days).

## Key finding

The prompt's suspected dead seam (`sellSpotLot` being a pure quote helper bypassed by a caller price on a livestock alias) is **not confirmed**. `sellSpotLot` is the live settlement function ([[src/farmbench/engine/markets.ts#sellSpotLot]]) with callers in `sellSpot`, `sell_spot`, `settle_elevator` and finished-good sales, and `PRODUCT_PRICE_ARGS` exists and is enforced. Two lower-severity drifts remain (see findings).

## Files

- [stage-1-orientation.md](./stage-1-orientation.md)
- [stage-2-tool-exposure.md](./stage-2-tool-exposure.md)
- [stage-3-parameter-rejection.md](./stage-3-parameter-rejection.md)
- [stage-4-engine-quote.md](./stage-4-engine-quote.md)
- [stage-5-friction.md](./stage-5-friction.md)
- [stage-6-livestock-price-aliases.md](./stage-6-livestock-price-aliases.md)
- [stage-7-no-mint-invariant.md](./stage-7-no-mint-invariant.md)
- [stage-8-settlement-evidence.md](./stage-8-settlement-evidence.md)
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)
