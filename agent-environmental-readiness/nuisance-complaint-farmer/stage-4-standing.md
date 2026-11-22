# Stage 4 — Standing: does a docking translate into economics?

[[lat.md/community-welfare#Community and welfare#Community standing]] says [[src/farmbench/engine/community.ts#communityStandingMultiplier]] and `adjustNeighbourStanding` "apply effects". This stage asks whether a complaint's −12 standing ever reaches cash, prices, contracts or NAV.

## What works

- **Standing is a real bounded integer.** `createNeighbourState` (`src/farmbench/engine/community.ts:77-107`) seeds standing 50; `adjustNeighbourStanding` (`:170-193`) and `clampStanding` (`:258-264`) keep it 0–100; `assertCommunity` (`src/farmbench/engine/state/invariants-community.ts:8-58`) validates the bound on every tick.
- **Bands report meaning.** `communityStandingBand` (`:62-69`) maps to `ally`/`friendly`/`neutral`/`strained`/`hostile`; `communityReport` (`:141-167`) surfaces bands via `get_community` and `get_reputation` (`src/farmbench/tools/registry/community.ts:68-121`).
- **Cooperative standing actions pay or cost cash and move the number.** `trade_with_neighbour` calls `adjustNeighbourStanding(..., +1 buy / +2 sell)` (`src/farmbench/tools/registry/community.ts:194,253`), `share_equipment` +5 (`:318`), `donate` +8 product or up to +12 cash (`:390-395,435-440`), and `hostAgritourism` applies `offering.standingDelta` (`src/farmbench/engine/diversified-enterprises.ts:317-322`). Each posts real ledger entries.

## What is broken or missing

- **The only price link is one narrow tool.** `communityStandingMultiplier` (`:72-74`) computes `0.95 + standing/1000` — a ±5% band, exactly 1.0 at the default 50. Its only production caller is `neighbourPriceCents` (`src/farmbench/tools/registry/community.ts:29-35`), used by `trade_with_neighbour` at `:155-156`. No market sale, input order, contract or lease reads it.
- **A single drift complaint is nearly invisible.** From standing 50 to 38 the multiplier moves 1.000 → 0.988, i.e. ~1.2% on an explicitly chosen neighbour trade. There is no compounding, floor, or access consequence.
- **The sign can reward poor standing.** `neighbourPriceCents` scales both buy and sell prices. A neighbour with low standing sells the agent inputs **more cheaply**, so a complaint-hit neighbour can become a marginally better source of purchased product — the opposite of a community-relations penalty.
- **No NAV or yield effect, by design.** The module header (`src/farmbench/engine/community.ts:1-7`) says standing is "deliberately not assets: no NAV value, no yield effect." `RawNavSums` (`src/farmbench/engine/scoring.ts:91-112`) indeed has no community/standing bucket.
- **Leases and sale terms use other axes.** `negotiate_lease` (`src/farmbench/tools/registry/community.ts:508-632`) reads `getCounterpartyReputation(state, 'landlord')`, not neighbour standing. Sale prices use `reputationPriceMultiplier` on `COUNTERPARTY` scores (`src/farmbench/engine/reputation.ts:18-28,61-69`) and a separate `marketSalePaths.counterpartyStanding` written by `deliveryWindowStandingDelta` (`src/farmbench/tools/registry/markets.ts:632-640`). `neighbourReputationKey` (`src/farmbench/engine/community.ts:252-255`) is written by `donate`/`file_complaint` but is not in `COUNTERPARTY`, so it never reaches those price paths.
- **Magnitude and band thresholds are uncalibrated.** −12 per complaint (~4% of a 0–100 scale) and the ±5% multiplier are provisional constants with no counterfactual test showing that good neighbourship beats neglect.

## Fix

1. Feed neighbour standing into the sale and input-quote paths: pass a standing-derived score into `reputationPriceMultiplier`/`reputationTermsMultiplier` equivalents at `src/farmbench/engine/market-system.ts:831` and `src/farmbench/engine/market-sale-paths.ts:129`, or add a dedicated `communityTermsMultiplier` with a larger, documented band (e.g. 0.90–1.10).
2. Make the trade direction monotonic: apply the multiplier only to prices the farm **receives** (sell side) and invert it for purchases, or gate purchases on a standing floor.
3. Wire standing into `negotiate_lease` (`src/farmbench/tools/registry/community.ts:517-630`) by combining neighbour standing with the landlord reputation score, so a hostile neighbour cannot still be a good tenant.
4. Add a `community` bucket to `RawNavSums`/`computeDetailedNav` only if the design intends standing to be an asset; otherwise publish an explicit `get_community_impact` read that estimates cash effect so the agent can plan.

**Verdict for this stage:** standing is a real number with a near-zero, occasionally perverse economic echo; it is not a viable profit lever.
