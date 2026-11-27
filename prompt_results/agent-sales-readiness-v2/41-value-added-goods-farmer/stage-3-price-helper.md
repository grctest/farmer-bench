# Stage 3: Price helper

Does `finishedGoodPriceCentsPerKg` have live callers and set the price the sale settles from?

## Design intent

lat.md/marketing-channels: finished-good sale paths and published prices.

## Source-verified evidence

- `finishedGoodPriceCentsPerKg` (`value-added-processing.ts:195-203`) maps `processed_<kind>` to `PROCESSING_LINES[kind].salePriceCentsPerKg`; it is called at `src/farmbench/tools/registry/markets.ts:125` inside `sellFinishedGoodLot` and at `:384` to route a `sell_product` invocation.
- The returned price is passed directly to `sellSpotLot` (`markets.ts:181-191`), so it is the settled unit price, not an advisory label.

## Verdict

WORKS — helper is live and authoritative for cash.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
