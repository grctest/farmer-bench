# Stage 8 — Evidence and settlement

Does the standing band change cash or state through advice, or is it display-only?

**Display-only.** The band is derived from finance state (`engine/advisories.ts:38-51`); it is returned by `get_standing` and embedded in `get_advice` guidance, but no handler or engine system consumes `standingWeight` to change cash, inventory, work orders, prices or NAV. `get_advice` declares `standingEffect: 'none'` (`tools/registry/info-advice.ts:340`, `744`).

## Evidence that exists

- Live path: `get_advice` → `standingRating` → `advisorAdvice` → payload
  (`info-advice.ts:378-405`).
- Live path: `get_standing` → `standingRating` → payload (`observe.ts:1419-1435`).
- Truth guard on advice observations (`info-network.ts:419-432`).
- Live reputation pricing, separate from standing (`market-sale-paths.ts:621`,
  `buyer-standing.ts:87`, `144-147`).

## Evidence that is missing

- No fixed-seed probe shows a band change altering a `get_field_status`-visible decision;
  by construction it cannot, because no decision reads the weight.
- No test asserts that `STANDING_WEIGHT` is applied to anything beyond the qualifier; the
  unit test (`tests/unit/engine/enh-slice-23.test.ts:195-215`) checks the text and
  preservation, not an effect.
- No evidence that an advisor's reliability is tracked, so "advisor standing" cannot be
  evaluated as a trust signal at all.

## Settlement

Standing never settles a sale or moves cash. Counterparty reputation does (06-reputation-link.md). The two must not be reported as one mechanism.

**Runtime not re-probed.**
