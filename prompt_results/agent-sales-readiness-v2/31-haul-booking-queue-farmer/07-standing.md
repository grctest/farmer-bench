# Stage 7 — Standing

**Question:** does `deliveryWindowStandingDelta` feed buyer terms the agent can observe next season?

**Docs:** `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/scoring.md#Settlement trust boundaries`, `lat.md/marketing-channels.md#Elevator and freight`.

## What works

- **source-verified** `deliveryWindowStandingDelta` writes `extendedSystems.marketSalePaths.counterpartyStanding`, which `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` reads (through aliases) and blends with the counterparty reputation and the regulator-compliance factor (`REGULATOR_COMPLIANCE_WEIGHT` 0.25). `standingKeyForBuyer` folds `spot_elevator`, `elevator-staff` and `elevator` onto one key, and processor ids onto their resolved key.
- **source-verified** The blended snapshot drives real money: `settle_elevator` reads `getBuyerStanding` for the price/terms multiplier and `buyerStandingBlock` for a `BUYER_SUSPENDED` refusal; `rankHaulDestinations` uses standing for the basis; `sell_spot` uses the destination's `priceMultiplier`; `settledLotPriceCents` applies the reputation price multiplier and delivery-miss penalty.
- **source-verified** It is observable: the observation's `buyerStanding` slice prints applied score, band, price/terms multipliers, delivery standing, penalty, blacklist cause and `enablingTool: get_market_standing`; `get_market_standing` dumps the raw `counterpartyStanding`, defaults and blacklist.
- **probe-verified (P3)** After one miss the processor record was visible as 64 in persisted state and the settlement read `buyerStanding: 64`.

## What is broken or missing

- **probe-verified (P6) / source-verified** The baseline is inverted: no delivery history reads as the reputation score (50 by default), while the first miss is recorded against a 70 baseline. One miss lifts the blended score from 50 to 57 (price 1.0 → 1.007, terms 1.0 → 1.014). Buyer terms get *better* after a missed window.
- **source-verified** Three different standing numbers are used for one decision: `deriveBuyerTerms` reads the raw `counterpartyStanding` (default 70 after a miss) for basis; `getBuyerStanding` averages reputation and delivery (57); `settle_elevator` applies the terms multiplier of the blend. The matrix's `basisCentsPerBu` can therefore disagree with the ticket's buyer terms. On top of that, the settlement price already carries `reputationPriceMultiplier` from `settledLotPriceCents`, and then `applyReputationTermsToSettlement` multiplies by `reputationTermsMultiplier` for the same score: standing is applied twice at the elevator but only once at `sell_spot`.
- **source-verified** Alias coverage is one-sided: `deriveBuyerTerms` indexes `counterpartyStanding[channel.id]` directly, so a miss written under `elevator` is not seen by the `spot_elevator` channel (and vice versa), even though `getBuyerStanding` folds them.
- **source-verified** `get_market_standing` returns only the raw seam; the band, multiplier and the days-late history that produced a score are not published there (the observation slice covers the applied view, but not the history).
- **source-verified** There is no on-time credit on the elevator path, so standing on this lens is a one-way ratchet down (from 70) with sales nudging it up via `recordSaleReputation` (+1/+2).
- **source-verified** "Next season" is not exercised: the scored horizon is one 365-day run and nothing carries standing between runs; the only multi-year case is a multi-year run (`--years` > 1), which the haul path does not document.

## Fix

1. Seed a miss against the same neutral baseline the read uses (50), or publish the 70 baseline as the neutral delivery score in both places.
2. Make `deriveBuyerTerms` call `getBuyerStanding` so ranking and settlement share one authority.
3. Publish the standing event history (miss day, bushels, days late, delta) from `get_market_standing`.
4. Award +2 on verified on-time delivery or remove the documented claim.
5. State explicitly that standing is run-scoped unless a multi-year horizon is selected.
