# Stage 3 - Standing and gate: does low standing block or shrink a channel?

## What the loop needs

`buyerStanding` should produce a band, and `buyerChannelGate` should enforce it on the real sale: suspended blocks, lower bands shrink capacity.

## Source trace

- `src/farmbench/engine/apiary-quality.ts#buyerStanding` (497-549): score from contract fulfilment, years trading and residue violations; bands preferred >=85, reliable >=60, watch >=30, else suspended; `premiumPct` from `BUYER_BAND_PREMIUM_PCT`; `inspectionFrequency`.
- `#buyerChannelGate` (963-993): suspended -> `BUYER_SUSPENDED`, saleable 0, price 0.5; otherwise `saleableLb = min(quantity, cap)` and `priceMultiplier` from band/premium. Its only production caller is `src/farmbench/tools/livestock/registry-livestock-sales.ts:1135-1165`, which refuses the sale when not allowed or when `saleableLb < quantity`.
- `buyerStanding` live callers: `specialty-contracts.ts:156` (`derivedApiaryBuyerStanding`, persisted by `withDerivedApiaryStanding` from `bees.ts:1867`), `registry-apiary-harvest.ts:312`, `registry-livestock-bees-actions.ts:721`, `1649`, `foundation.ts:800`.
- The sale also re-derives the band from state and takes the worse of persisted and derived (`registry-livestock-sales.ts:1117-1125`), so a forged preferred label cannot upgrade.

## What works

Standing is authoritative and anti-forgery: the worst of persisted and derived band wins; suspended blocks; capacity shrinks by band; the band premium applies to price (line 1241).

## What is broken or missing

**Empty bands pay 0% premium but keep reliable capacity (F-20-01).** At `registry-livestock-sales.ts:1104-1134`, when no apiary entry has a persisted standing, `worst` defaults to `reliable` and `authoritativeBand` resolves to `reliable` (capacity 500 lb), but `buyerPremiumPct = bands.length === 0 ? 0 : buyerStandingPremiumPct(...)` sets the premium to 0 instead of the reliable 2%. The same band therefore prices at two different premiums.

## Fix

Always derive the premium from the resolved band: `buyerPremiumPct = buyerStandingPremiumPct(authoritativeBand)`.
