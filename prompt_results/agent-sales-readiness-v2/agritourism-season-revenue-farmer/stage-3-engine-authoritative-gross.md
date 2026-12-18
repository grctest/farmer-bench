# Stage 3 - Engine-authoritative gross

- Status: **works, with a private standing formula**.
- Evidence: **runtime-probed** + **source-verified**.
- Symbols: `src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS` (32-73),
  `#hostAgritourism` (611-618), `src/farmbench/engine/community.ts#communityStandingMultiplier`
  (144-146), `#averageCommunityStanding` (343-354), `#COMMUNITY_DEFAULT_STANDING` (86),
  `src/farmbench/engine/ancillary-income.ts#ancillaryIncomeCents` (49-64),
  `#cappedAncillaryIncomeCents` (66-75), `#ancillaryDominanceGuard` (183-193).
- Docs: `lat.md/enterprise-economics.md#Diversified enterprises`,
  `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/community-welfare.md#Community standing`.

## What works

- Gross is fully engine-derived: `revenueCents = round(pricePerHeadCents * heads * standingFactor)`
  (`diversified-enterprises.ts:613-615`). Every term except `heads` comes from the published
  `AGRITOURISM_OFFERINGS` table; the tool schema has no price argument, and there is no caller
  rate to ignore.
- Labour is priced from the same table: `round(labourMinutesPerHead * heads * 1800 / 60)`
  (`:616-618`, `DIRECT_LABOUR_CENTS_PER_HOUR = 1_800`).
- The head count is bounded by the offering's own cap before any price is computed, so a caller
  cannot inflate heads past the published maximum.
- Probe, 60-head u-pick at standing 50: `revenueCents 102600` = 60 x 1800 x 0.95, labour 10,800.

## What is broken or missing for an AI agent

1. **Private, lower standing curve.** `hostAgritourism` computes
   `max(0.8, min(1.2, 0.9 + standing/1000))` (`:611-612`) instead of the published
   `communityStandingMultiplier` `0.95 + standing/1000` (`community.ts:144-146`). Probe:
   `publishedMultiplierAt50 1` vs `agritourismFactorAtStanding50 0.95`. The clamp is also
   partly dead: with standing in 0..100 the result can only span 0.9..1.0, never 0.8 or 1.2.
2. **One neighbour, not the community.** The read is `state.neighbours?.[0]?.standing`, i.e.
   array order (`neighbour-hansen` in the shipped catalog), while the rest of the engine uses
   `averageCommunityStanding` or a named counterparty. Hosting also credits the standing delta
   to that same first neighbour only (`:648-653`). The sales lens therefore depends on one
   neighbour's score and one array position.
3. **Wrong no-neighbour default.** `?? 100` gives a missing neighbour the maximum standing,
   whereas the engine default is `COMMUNITY_DEFAULT_STANDING = 50`. On a farm with no
   neighbours the event would pay a 1.0 factor instead of the canonical 0.95.

   (In the shipped opening seven neighbours exist at standing 50, so the practical effect is
   the 5% haircut described in point 1.)
4. **No ancillary cap or dominance guard.** `lat.md/enterprise-economics.md#Ancillary income`
   calls diversified enterprises "the other ancillary-income arm" and
   `ancillary-income.ts` defines a per-phase cap, a 4,000,000c season ceiling and a dominance
   guard - but `hostAgritourism` calls none of them. `record_ancillary_income` does
   (`tools/registry/finance.ts:3001,3016,3019`). The probe's single morning event grossed
   102,600c against a 6,000c morning cap. The 40-event lifetime cap (stage 5) incidentally
   bounds the year, but the published "all ancillary income combined" rule is not enforced on
   this arm.
5. **No demand, weather or within-season variation.** Every day inside a window pays the same
   price for the same offering; only standing (0.9..1.0) moves the number. There is no visitor
   demand curve, no weather cancellation, and no venue requirement, so a harvest dinner for 24
   people needs no barn, kitchen or capital. The table itself is labelled "provisional bands"
   (`:29`) and no calibration band covers it.
6. **Revenue is not reconstructable from the event record.** `AgritourismEvent` stores
   `revenueCents`/`labourCostCents` but not the standing or factor used, so an auditor cannot
   recompute the posted gross from persisted state after standing changes.

## Fix

- Replace the inline formula with `communityStandingMultiplier(state.neighbours?.[0]?.standing
  ?? COMMUNITY_DEFAULT_STANDING)` (or `averageCommunityStanding(state)`), and use the same value
  for the standing delta target. Publish `standingFactor` and `standingBasis` in the result and
  the event record.
- Route the gross through `cappedAncillaryIncomeCents`/`seasonAncillaryRemainingCents` and
  report `ancillaryCapped`/`seasonRemainingCents`, or document explicitly that diversified
  enterprises are outside the ancillary cap and remove the "other ancillary-income arm" claim.
- Add a demand/weather factor (or at least a documented flat-demand decision) and a venue or
  capital prerequisite to the offering table.
- Add the offering constants to the provisional register and a calibration band.
