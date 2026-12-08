# 29 - Spot-sale anti-mint farmer

**Entity:** the caller-safe spot-sale loop: an agent lists a held lot, reads the live buyer bid, calls `sell_spot` with identifiers/quantity only, and reconciles cash to the engine quote minus friction.

**Lens:** caller-supplied prices are rejected and the engine quote rules, so no path may mint cash.

## Verdict

- **Overall: Fully functional -> Partially functional.**
- **Technical result:** the anti-mint loop is exposed, reachable and settled from engine state. `sell_spot` is registered, caller price aliases are rejected, the engine quote is authoritative, the 2x anti-mint cap and lot-value floor hold, friction is posted to the ledger, and livestock product sales reject price aliases too.
- **Economic result:** proceeds are engine-quoted; no cash-mint path was found by source reading. A full 365-day run was **not re-probed** (fixed evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days).

### Enhancement pass

Re-verified by source reading only (no harness run; runtime not re-probed). Counts: **1 confirmed / 1 corrected / 0 invalidated / 1 new**.

- S29-2 was corrected: the reported-price/friction divergence is real, but its trigger is the `sample`-grade settlement branch (markets.ts:945-949), not the 2x cap, which bounded multipliers cannot reach on this path.
- NEW-01 (Medium) was added: a named-but-unknown `lotId` is priced without any lot and then `sellSpot` settles the first matching lot, so a caller assertion can move proceeds and the settled lot differs from the priced one. This is why the overall verdict drops to Partially functional; the core anti-mint loop itself is still live.

## Key finding

The prompt's suspected dead seam (`sellSpotLot` being a pure quote helper bypassed by a caller price on a livestock alias) is **not confirmed**. `sellSpotLot` is the live settlement function ([[src/farmbench/engine/markets.ts#sellSpotLot]]) with callers in `sellSpot`, `sell_spot`, `settle_elevator` and finished-good sales, and `PRODUCT_PRICE_ARGS` exists and is enforced. Three lower-severity drifts remain (see findings).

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
