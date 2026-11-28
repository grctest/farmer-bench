# Stage 6 — Price and terms

**Verdict: works.** Standing changes spot prices, custom-work quotes, published terms and NAV — not just a number. **[source-verified]**

**Design intent.** `lat.md/compliance-trade.md` expects complaint consequences in market terms.

**Current source trace.**
- `tools/registry/community.ts:854-860` computes `saleUnitPriceCents = max(1, round(quote.priceCentsPerUnit × communityStandingMultiplier(neighbour.standing)))` for bushel spot sales; `:322` publishes per-neighbour `termsMultiplier`.
- `tools/work-order-planning.ts:491-493` uses `communityStandingMultiplier` for custom-work quotes; `tools/registry/finance.ts:1800` and `community.ts#postCustomWorkStanding` (~872) write standing on reputation and neighbour stores in one transition.
- `observe.ts:2634-2637` publishes the aggregate terms multiplier; `scoring.ts`'s `standingCents` books standing into NAV at 400 cents/point. **[source-verified]**

**Runtime probe.** Multiplier range 0.96–1.04 (10→90 standing), terms multiplier 1.04→0.96 (stage 4). **[runtime-probed]**

**What works / gaps.** Real price and NAV consequences with a single multiplier authority. Gap: the spot-price effect applies only where a neighbour is selected; commodity sales through other outlets ignore standing. **[source-verified]**

**Fix (Medium if standing is a farm-wide reputation, else Low).** Apply `communityTermsMultiplier(averageCommunityStanding(state))` at the generic spot/elevator outlet (`engine/markets.ts`, reusing `community.ts#communityStandingNavHint`).
