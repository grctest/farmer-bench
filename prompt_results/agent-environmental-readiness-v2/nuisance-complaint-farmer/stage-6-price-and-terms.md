# Stage 6 — Price and terms

**Verdict: Works.** Standing changes spot prices, custom-work quotes, published terms and NAV — not just a number.

**Design intent.** `lat.md/compliance-trade.md` expects complaint consequences in market terms.

**Source-verified trace (S).**
- `tools/registry/community.ts:842-860` computes `saleUnitPriceCents = max(1, round(quote.priceCentsPerUnit × communityStandingMultiplier(neighbour.standing)))` for bushel spot sales; `:322` publishes per-neighbour `termsMultiplier`.
- `tools/work-order-planning.ts:491-493` uses `communityStandingMultiplier` for custom-work quotes; `tools/registry/finance.ts:1787` and `engine/community.ts#postCustomWorkStanding:498-514` write standing on both reputation and neighbour stores in one transition.
- `observe.ts:2528` publishes the aggregate terms multiplier to NAV hints; `scoring.ts#standingCents:399-423` books standing into NAV at 400 cents/point.

**Runtime probe (R).** Multiplier range 0.96–1.04 (10→90 standing), terms multiplier 1.04→0.96, from stage 4.

**What works / gaps.** Real price and NAV consequences with a single multiplier authority. Gap: the spot-price effect applies only where a neighbour is selected for the sale; commodity sales through other outlets ignore standing.

**Fix.** If standing is meant to be a farm-wide reputation, apply `communityTermsMultiplier(averageCommunityStanding(state))` at the generic spot/elevator outlet too (`engine/markets.ts`, reusing `community.ts#communityStandingNavHint`) (Low/Medium).
