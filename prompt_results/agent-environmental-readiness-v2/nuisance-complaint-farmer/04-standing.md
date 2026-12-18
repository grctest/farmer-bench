# Stage 4 — Standing

Question: does standing dock translate into economics?

## What works

- **source-verified** standing is clamped 0..100 around a 50 default, banded ally/friendly/neutral/strained/hostile at 85/65/35/15 (community.ts:81-86, 132-140, 1173-1180); `communityStandingMultiplier` is `0.95 + standing/1000` (0.95-1.05) and `communityTermsMultiplier` moves 0.001 per point from 50 (community.ts:144-155).
- **source-verified** the NAV book is live: `(pricedStanding - 50) * STANDING_CENTS_PER_POINT` at 400 cents/point per neighbour inside `environmentalQualityBreakdown` (scoring.ts:412-414, 629-653), in both holding and forced bases.
- **source-verified** `respond_to_complaint` prices mitigation at `max(100, debit*100)` cents and restores `min(12, debit)` standing (tools/registry/community.ts:1836-1862), and `adjustNeighbourStanding` stamps the interaction clock (community.ts:549-573).
- **source-verified** `assertStandingReloadRoundTrip` pins that standing keys and the multiplier survive a snapshot round trip (invariants-standing-reload.ts:22-97), and complaints mirror into `neighbour:<id>` reputation (reputation.ts:443-458).

## Gaps

- The donation neutralizer disagrees between NAV and the report and can make a gift a write-down (NF-4).
- `COOP_PREMIUM_MIN_NEIGHBOUR_STANDING` is published but eligibility is decided by band order, a duplicate threshold authority (NF-13).
- `DriftComplaintChain.termsMultiplier` is dead and mislabels a price multiplier as terms (NF-14).
- Two tool paths write neighbour standing directly, bypassing `adjustNeighbourStanding`/reputation mirroring (NF-16).
- The module header still says neighbours carry "no NAV value" (NF-20).
- Standing never decays toward neutral, and the mitigation exchange rate (100c cash per point vs 400c NAV per point) is untagged and uncalibrated (NF-18).

## Fix

- Use one shared `pricedStandingPoints` helper in both scoring and reporting.
- Derive `premiumEligible` from `COOP_PREMIUM_MIN_NEIGHBOUR_STANDING` (or delete the constant).
- Route direct writers through `adjustNeighbourStanding` + `recordCommunityReputation`.
- Register the standing constants as provisional and refresh the header.
