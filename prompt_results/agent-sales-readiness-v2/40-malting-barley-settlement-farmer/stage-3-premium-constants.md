# Stage 3: Premium constants

Are `MALTING_PREMIUM_CENTS_PER_BU` and `MALTING_FEED_DISCOUNT_CENTS_PER_BU` consumed by a payment?

## Design intent

lat.md/marketing-channels#Specialty contracts: contract price over mark in spec, feed price less discount out of spec.

## Source-verified evidence

- Both constants are defined at `src/farmbench/engine/market-sale-paths.ts:293-294` (150c premium, 40c discount) — **not** in `specialty-contracts.ts` as earlier audits implied; they are still live.
- Consumed at `markets-specialty.ts:1524-1528` (`feedPrice = price − 40`, `contractPrice = price + 150`), at `src/farmbench/tools/registry/logistics.ts:72-73,1692-1695`, and quoted at `quotes.ts:52,380`.
- Two application sites (specialty tool and logistics tool) independently apply the same constants, creating drift risk if one is changed.

## Verdict

WORKS (constants are live) / LOW (definition site differs from prompt citation; duplicate application sites).

## Finding (LOW)

Premium/discount constants live in `market-sale-paths.ts` and are applied at two independent sites.

**Evidence:** market-sale-paths.ts:293-294; markets-specialty.ts:1524-1528; logistics.ts:1692-1695

**Fix:** Expose a single `maltingPricePairCents(mark)` helper in `market-sale-paths.ts` and call it from both tools.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
