# Stage 01 - Identity, discovery and standing (stages 1-3)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 1 - Identity and catalog

**Verdict: fully functional.**

- `src/farmbench/catalog/data/community/neighbours.json:17-27` declares
  `neighbour-orchard`, "Orchard Ridge", kind `farm`, 45 acres, crop `pumpkin`,
  1.2 km, bearing east, `sensitive_crop: true`, `water_body: false`, standing 50.
- It is loaded by `loadCommunityCatalog` (`catalog/community.ts:9`) with unique-id
  validation (`:39-53`) and becomes a persisted `NeighbourState` via
  `createNeighbourState` (`engine/community.ts:202-235`), not a display-only name.
- Reputation key: there is no static `COUNTERPARTY` entry for it; the key is the
  derived `neighbour:neighbour-orchard` written by `recordCommunityReputation`
  (`engine/reputation.ts:459-473`) and `neighbourReputationKey`
  (`engine/community.ts:966-968`).

## Stage 2 - Discovery and interaction

**Verdict: fully functional (with the share-equipment defects in stage 8).**

- Discovery: `get_community` -> `communityReport`
  (`registry/community.ts:486`; `engine/community.ts:476-560`) returns id, name,
  kind, standing, band, complaints, distance and bearing.
- Documented interactions with this neighbour all route through public tools:
  - `trade_with_neighbour` (`registry/community.ts:875`): `farm` is an eligible
    kind (`TRADE_COUNTERPARTY_KINDS`, `engine/community.ts:99-102`).
  - `share_equipment` / `return_equipment` (`registry/community.ts:1160,1286`).
  - `spray_field` (`registry/field-work.ts:370`) can file a drift complaint
    against it through `applySprayDriftComplaints`
    (`engine/crop-interventions.ts:330-430`).
- No player tool leases land from this neighbour: it is not in
  `catalog/data/community/landlords.json` and not a `landlordId`.

## Stage 3 - Standing and effect

**Verdict: fully functional.**

- `DEFAULT_REPUTATION_SCORE = 50`, `reputationBand`,
  `reputationPriceMultiplier`, `reputationTermsMultiplier` and `adjustReputation`
  are at `engine/reputation.ts:55,99-117,208-260`.
- `adjustNeighbourStanding` (`engine/community.ts:570-600`) clamps 0..100 and
  persists the orchard's standing; `trade_with_neighbour` prices it with
  `communityStandingMultiplier` for sales and `communityTermsMultiplier` for
  purchases (`registry/community.ts:171-181,915-925`), both from the persisted
  neighbour row - never a caller label.
- For the reputation graph, complaints and donations mirror the applied delta
  through `recordCommunityReputation` (`engine/reputation.ts:459-473`), and
  `get_reputation('neighbour:neighbour-orchard')` returns the live neighbour
  standing plus band and terms multiplier (`registry/community.ts:425-450`).
- Gap: `get_reputation('neighbour-orchard')` (the id as `get_community` prints
  it) does not resolve the neighbour prefix; the generic branch returns a
  neutral default record (score 50) that is not the persisted standing - NO-M3.

## Evidence matrix

| Stage | Tool | Registration | Handler | Mutation | Persisted | Observation | Evidence |
|---|---|---|---|---|---|---|---|
| 1 | `get_community` | `registry/community.ts:486` | `communityReport` | none | `neighbours[]` | per-neighbour row | source-verified |
| 2 | `trade_with_neighbour`, `share_equipment`, `spray_field` | `registry/community.ts:875,1160`; `registry/field-work.ts:370` | same | cash, loans, complaints | `neighbours`, `communityEquipmentLoans` | `get_community` | source-verified |
| 3 | `get_reputation` | `registry/community.ts:417` | neighbour branch `:425-450` | `adjustReputation`/`adjustNeighbourStanding` | `neighbours[].standing`, reputation graph | band + terms multiplier | source-verified |
