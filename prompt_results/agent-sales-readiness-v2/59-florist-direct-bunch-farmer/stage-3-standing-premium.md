# Stage 3: Standing premium — The florist-direct-bunch farmer

**Stage verdict: works-with-gap.** The standing-scaled engine quote is what settles; the channel readout advertises the unscaled catalog premium.

## Intent from the design docs
`lat.md/community-welfare.md#Community and welfare#Counterparty reputation` says standing changes realized terms; `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` names the helper that settles a graded lot.

## What the current source actually does
- **runtime-probed:** seed 1 `sell_direct` on a `florist_a` bunch lot settles at `priceCentsPerUnit:100`, `revenueCents:1000` for 10 bunches, with standing 50. The readout in the same run reports `effectivePremiumPct:18` while `directPremiumPct(18, 50) = 9`.
- **source-verified:** `src/farmbench/engine/direct-channels.ts#directPremiumPct` scales by `standing/100`; `#directSalePriceCents` and `src/farmbench/tools/registry/market-channels.ts:928-944` feed `settledLotPriceCents`, so the scaled value is authoritative at settlement.
- **runtime-probed:** seed 2 reproduced the same direction (100c/unit, cash +400 net of labour), confirming the result is not seed-specific.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe59-seed2.ts`
- Seed: `1`
- Observed ledger delta: cash +400 net (revenue 1,000 - labour 600); standing +1; price 100c
- Source symbols inspected: `src/farmbench/engine/direct-channels.ts#directPremiumPct`, `#directSalePriceCents`, `src/farmbench/tools/registry/market-channels.ts:928-944`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
