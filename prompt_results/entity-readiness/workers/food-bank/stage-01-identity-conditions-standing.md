# Stage 01 - Identity, conditions and standing (stages 1-3)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 1 - Identity, role and reachability

**Verdict: fully functional.**

- Catalog: `src/farmbench/catalog/data/community/neighbours.json:58-67` declares
  `neighbour-foodbank`, "Milltown Food Bank", kind `food_bank`, 3.1 km south,
  standing 50. `loadCommunityCatalog` (`catalog/community.ts:9`) loads it and
  `assertCommunityReferences` (`:39-53`) enforces unique ids, so `findNeighbour`
  (`engine/community.ts:235`) resolves it uniquely.
- Exposure: `donate` is registered once in `communityToolEntries`
  (`registry/community.ts:1380`), phase `M/A/E`, with a closed generated schema
  that admits `neighbourId/neighbour_id/recipient`, `product`, `productId`,
  `lotId/lot_id`, `quantity/qty`, `amountCents/amount_cents/amount` and
  `actingAs/operator/operatorId` (`tools/input-schema-fallbacks.ts:44-63`).
- Classification: `counterpartyKindForNeighbour`
  (`engine/community.ts:113-120`) returns `food_bank` for this kind and
  `counterpartyKind('neighbour-foodbank')` returns `unknown` - it is not a
  buyer, supplier or co-op (`engine/negotiation.ts:21-66`). No sale tool accepts
  a neighbour id, and `DONATION_COUNTERPARTY_KINDS` is exactly
  `food_bank`/`town` (`engine/community.ts:94-97`).
- `get_community` reports id, name, kind, standing, band, complaints, distance
  and bearing for every neighbour (`engine/community.ts:476-560`).

## Stage 2 - Best and worst conditions and donation assignment

**Verdict: partially functional.**

- Before accepting, `donate` resolves the lot (`resolveDonationLot`,
  `engine/community.ts:307-330`), checks quantity, owner authority, intake
  phase, replay and then the shared safety gate
  (`registry/community.ts:1412-1472`). A held, residue-failed, untraceable or
  unsound lot is refused with the specific gate code and an `enablingTool`
  (`lotConsumptionBlock`/`neighbourSaleBlock`, `engine/food-safety.ts`).
- Best conditions (sound but unsellable, clean traceability, positive standing,
  capacity available) are accepted; worst conditions (contaminated, missing
  traceability, low standing, cash disguised as a donation) are refused or
  bounded: a low-standing neighbour simply earns standing up to the 100-point
  donated cap, and cash gifts go through the `charity` expense account, never
  into cash.
- Gap: the product branch reads only `product`, not the `productId` alias the
  schema admits (`registry/community.ts:1397`). A call with `productId` (and an
  `amountCents`) silently takes the cash branch - FB-M1.

## Stage 3 - Standing as the gating credential and reputation

**Verdict: fully functional.**

- `adjustNeighbourStanding` (`engine/community.ts:570-600`) clamps 0..100 and
  persists the change plus last-interaction stamps; `commitDonation`
  (`registry/community.ts:323-395`) writes the receipt and standing in one
  transition and mirrors `neighbour:neighbour-foodbank` reputation via
  `recordCommunityReputation` (`engine/reputation.ts:459-473`).
- Growth is bounded: product gift +8, cash gift `min(12, 2 + cents/25,000)`,
  further capped by `100 - donationStandingPoints` per neighbour
  (`registry/community.ts:340-346`). Callers cannot inject standing: it is not
  read from input anywhere in `donate`.
- Observability/persistence: `get_community` returns the donation records and
  `donationStandingPoints`-based `pricedStanding` (`engine/community.ts:538-548`);
  standing persists in `state.neighbours` across ticks and years.

## Evidence matrix

| Stage | Public tool | Schema | Handler | Engine mutation | Persisted | Observation | Evidence |
|---|---|---|---|---|---|---|---|
| 1 | `donate`, `get_community` | generated closed fallback | `registry/community.ts:1390`; `:486` | none (read) | `neighbours[]` | `communityReport` | source-verified |
| 2 | `donate` | same | `:1390-1610` | inventory consume / cash credit | `foodBank.donations` | `get_community` intake | source-verified |
| 3 | `donate` | same | `commitDonation` `:323` | `adjustNeighbourStanding` + reputation | `neighbours[].standing`, `foodBank.donationStandingPoints` | `pricedStanding`, band | source-verified |
