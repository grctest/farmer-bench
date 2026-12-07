# Findings and fixes - neighbour orchard

Counts: Critical 0, High 0, Medium 2, Low 2.

## ORC-M1 - Neighbour pricing bypasses the reputation-graph helpers

- Severity: Medium
- Evidence: source-verified
- Symbol: `registry/community.ts#trade_with_neighbour` (902-911, 1005-1011);
  `engine/community.ts#communityStandingMultiplier` (142-144)
- Why it matters: the audit contract names `reputationPriceMultiplier`,
  `reputationTermsMultiplier` and `adjustReputation` as the standing authority for
  `neighbour-orchard`. The trade handler instead prices from `neighbour.standing` through
  community multipliers; the `neighbour:<id>` reputation record is written but not read for pricing
  (the `get_reputation` neighbour branch even overrides the record with neighbour standing,
  `registry/community.ts:420-447`). Two stores must stay in lockstep by convention rather than by
  construction.
- Fix: make one store authoritative. Either price from `getBuyerStanding`/`reputationTermsMultiplier`
  on the mirrored key, or drop the mirrored reputation write and document the neighbour standing as
  the single authority.
- Positive regression: a complaint drops both stores and the next trade quote reflects the drop.
  Negative: a direct write to `reputation.counterparties['neighbour:neighbour-orchard']` cannot
  change the trade price while the neighbour standing is unchanged.

## ORC-M2 - `get_drift_risk` lets caller wind values override weather

- Severity: Medium
- Evidence: source-verified
- Symbol: `registry/community.ts#get_drift_risk` (1836-1846); description 1829
- Why it matters: the tool description says caller wind values are "advisory only", but
  `windMs` and `windDirectionDeg` from the input are passed straight into
  `driftComplaintRisk`, overriding `dailyWeather`. An agent can pass a headwind to make the orchard
  look unexposed (or a tailwind to inflate risk). The spray path itself recomputes geometry from the
  seed, so this is not a cash exploit, but the observation is caller-controllable and contradicts its
  contract.
- Fix: compute risk from `dailyWeather(seed, day)` and report any caller values as `ignoredArgs`
  (or accept them only under an explicit `whatIf: true` that is labelled advisory).
- Positive regression: with calm easterly wind toward the orchard, risk > 0 and the decision holds.
  Negative: passing `windDirectionDeg: 270` does not change the reported real risk (or is echoed as
  ignored).

## ORC-L1 - No pre-seeded reputation key for the orchard

- Severity: Low
- Evidence: source-verified
- Symbol: `reputation.ts:18-42` (`COUNTERPARTY` has no neighbour entries); `reputation.ts:483-491`
- Why it matters: `neighbour:neighbour-orchard` exists only after the first write, so
  `get_reputation` without the neighbour-prefix special case would return a neutral default. The
  neighbour branch masks this by reading `neighbours[].standing`, but the reputation graph itself is
  empty at opening.
- Fix: seed `neighbour:<id>` records for catalog neighbours in `createReputationState`, or document
  that neighbour standing lives only in `neighbours[]`.
- Positive: `get_reputation('neighbour:neighbour-orchard')` at opening returns the catalog standing.
  Negative: seeding must not change any price at neutral 50.

## ORC-L2 - Complaint chain labels a sale multiplier as "terms"

- Severity: Low
- Evidence: source-verified
- Symbol: `community.ts:893` (`termsMultiplier: communityStandingMultiplier(standing)`)
- Why it matters: `communityStandingMultiplier` is the sale-price multiplier; the purchase/terms
  authority is `communityTermsMultiplier`. The chain field is named `termsMultiplier`, so consumers
  can apply the wrong direction.
- Fix: report both, or use `communityTermsMultiplier` for a field named terms and rename the price
  field.
- Positive: at standing 80 the reported terms match `communityTermsMultiplier(80)`. Negative: a
  consumer cannot read a sale multiplier from a terms-labelled field.
