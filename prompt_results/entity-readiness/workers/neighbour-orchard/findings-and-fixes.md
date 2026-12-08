# Findings and fixes - neighbour orchard

Counts: Critical 0, High 0, Medium 2, Low 2 (original). After the enhancement pass: Medium 3 (ORC-M1, ORC-M2, NEW-01), Low 1 open (ORC-L2; ORC-L1 invalidated).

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
- Re-verified: `src/farmbench/tools/registry/community.ts:902-911`, `:1005-1011`, `:420-447`;
  `src/farmbench/engine/community.ts:142-144` (source-verified). The mirrored record is pre-seeded
  at opening (`src/farmbench/engine/scenario.ts:806-810`), and `get_reputation` masks the record
  with the row (`src/farmbench/tools/registry/community.ts:428-445`), so the record is effectively
  write-only for neighbours.
- Cross-report note (enhancement pass): the "drop the mirrored write" branch of the fix collides
  with the mirror-completeness fixes in neighbour-creek NC-01, neighbour-town NT-01 and
  neighbour-orchard NEW-01; do not remove the mirror while those are open.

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
- Re-verified: `src/farmbench/tools/registry/community.ts:1829` (description "advisory only"),
  `:1833-1846` (`dailyWeather(seed, day)` computed, then caller `windMs`/`windDirectionDeg`
  override it), `:1842-1855` (risk and `sprayDriftDecision` from the overridden values)
  (source-verified).

## [INVALIDATED] ORC-L1 - No pre-seeded reputation key for the orchard

**Invalidated (enhancement pass):** `src/farmbench/engine/scenario.ts:806-810` seeds `neighbour:<id>` for every catalog neighbour at opening, so `neighbour:neighbour-orchard` exists before any write and the graph is not empty. Fix disposition: already implemented (at scenario build rather than in `createReputationState`).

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
- Re-verified: `src/farmbench/engine/community.ts:893` is exactly
  `termsMultiplier: communityStandingMultiplier(standing)` inside `recordDriftComplaintAtMagnitude`
  (`:861-896`); `communityStandingMultiplier` is the sale-price multiplier (`registry/community.ts:177-180`),
  the purchase/terms authority is `communityTermsMultiplier` (`:150-153`). No consumer of
  `DriftComplaintChain.termsMultiplier` exists in `src/` (grep), so today the mislabel is API-level
  only (source-verified).

## New findings (enhancement pass)

## NEW-01 (Medium) Drift and Night complaints update the orchard row but not `neighbour:neighbour-orchard`

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/community.ts#recordNeighbourComplaint` (`:625-642`);
  `#applyCommunityComplaintEvents` (`:1370-1468`); `#recordDriftComplaintAtMagnitude` (`:861-896`);
  spray caller `src/farmbench/engine/crop-interventions.ts:412-432`; bees/livestock callers
  `src/farmbench/engine/bees.ts:1801-1811`, `src/farmbench/engine/livestock-husbandry.ts:1732-1736`.
- Why it matters: the tool layer mirrors both stores through `mirrorNeighbourStanding`
  (`src/farmbench/tools/registry/community.ts:157-169`), but every complaint raised by the engine
  writes only `neighbours[].standing`. The observation `reputation` list and `get_reputation`
  without an id read the graph (`src/farmbench/engine/observe-views.ts:3699-3708`), while
  `get_community` and NAV read the row (`src/farmbench/engine/scoring.ts:424-447`); after a drift
  complaint the two disagree. `respond_to_complaint` then adds its restore to the graph
  (`src/farmbench/tools/registry/community.ts:1783-1796`), which can invert the gap.
- Fix: mirror inside `recordNeighbourComplaint`, reconcile on response and add a row-vs-graph
  invariant. Same root cause as neighbour-creek NC-01 and neighbour-town NT-01 - fix once.
- Positive regression: one drift complaint against the orchard lowers both stores by the same
  delta.
- Negative regression: an unknown-neighbour complaint leaves both stores unchanged.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| ORC-M1 | Confirmed - mechanism re-verified; cross-report collision on dropping the mirror noted |
| ORC-M2 | Confirmed - re-verified at `:1829-1855` |
| ORC-L1 | Invalidated - neighbour reputation records are seeded at opening (`scenario.ts:806-810`) |
| ORC-L2 | Confirmed - re-verified; no consumer today |
| NEW-01 | New - drift/Night complaint paths do not mirror the reputation graph |

Counts across the 4 original findings: confirmed 3, corrected 0, invalidated 1, new 1. Evidence
classes: source-verified for all material claims; committed-artifact 0; runtime-probed 0;
historical 0. Runtime not re-probed.
