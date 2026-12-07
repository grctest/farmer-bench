# Stages 1-3: identity, best/worst conditions, standing

## Evidence matrix

| Stage | Tool & schema | Registration | Handler | Mutation | Night | State/invariant | Observation | Source | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| 1 Identity | `get_community`, `donate{neighbourId,...}`, `get_reputation` | community, `M/A/E` (`get_*` `*`) | `communityToolEntries` | none | n/a | catalog neighbour; `counterpartyKindForNeighbour` | id/kind/standing/distance/bearing | `neighbours.json:61-71`; `community.ts:113-119`; `registry/community.ts:475-489,1346-1364` | source-verified |
| 2 Conditions | `donate` product branch | community | `resolveDonationLot`, `donationPreconditions`, safety gates | inventory reduced only on OK | n/a | lot holds/grade/traceability | `INVALID_COUNTERPARTY`, `INTAKE_CAPACITY_EXCEEDED`, safety code | `registry/community.ts:1379-1454`; `community.ts:282-326` | source-verified |
| 3 Standing | `donate`, `get_reputation` | community | `commitDonation` -> `mirrorNeighbourStanding` | bounded +gain on neighbour and `neighbour:<id>` rep | n/a | `donationStandingPoints`, `neighbour.standing` | `standingGain`, band | `registry/community.ts:335-384`; `community.ts:570-593`; `reputation.ts:420-427` | source-verified |

## Trace

- The catalog loads exactly one `neighbour-foodbank` (kind `food_bank`, 3.1 km south, standing 50)
  and the loader rejects duplicate ids (`neighbours.json:61-71`; `catalog/community.ts:38-53`).
- `counterpartyKindForNeighbour` returns `food_bank` for this kind, `community` for the town and
  `ineligible` otherwise (`community.ts:113-119`); the donation precondition accepts only
  `food_bank`/`town` (`community.ts:94-97`; `registry/community.ts:268-278`).
- `trade_with_neighbour` accepts only `farm`/`beekeeper` (`community.ts:99-102`;
  `registry/community.ts:873-884`), so the food bank is **not** a trade outlet in current source -
  see FB-L1.
- Standing moves through `adjustNeighbourStanding` (clamped 0..100) and the mirrored
  `recordCommunityReputation('neighbour:<id>')` in one transition (`community.ts:570-593`;
  `reputation.ts:420-427`). Callers cannot inject a standing value.
