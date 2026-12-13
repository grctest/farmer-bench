# Stage 01 - Identity, discovery and standing (stages 1-3)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 1 - Identity and catalog

**Verdict: fully functional.**

- `src/farmbench/catalog/data/community/neighbours.json:40-49` declares
  `neighbour-creek`, "Cedar Creek", kind `water_body`, 0.4 km south,
  `water_body: true`, standing 50.
- Loaded by `loadCommunityCatalog` (`catalog/community.ts:9`) with unique-id
  validation (`:39-53`) and persisted as a `NeighbourState` by
  `createNeighbourState` (`engine/community.ts:202-235`).
- Reputation key is the derived `neighbour:neighbour-creek`
  (`engine/community.ts:966-968`, `engine/reputation.ts:459-473`); there is no
  static `COUNTERPARTY` entry, and the creek is also the named
  `WATER_SETBACK_NEIGHBOUR_ID` (`engine/community.ts:739-740`).

## Stage 2 - Discovery and interaction

**Verdict: fully functional.**

- Discovery: `get_community` -> `communityReport`
  (`registry/community.ts:486`; `engine/community.ts:476-560`).
- Interactions routed to the creek:
  - `spray_field` (`registry/field-work.ts:370`) - pre-spray drift risk and
    post-completion drift complaints (`applySprayDriftComplaints`,
    `engine/crop-interventions.ts:330-430`).
  - `get_drift_risk` (`registry/community.ts:1864-1920`) - drift risk and the
    water-setback advisory.
  - `apply_manure` (`registry/manure.ts:564-590`) - manure setback check using
    the field water distance.
  - `respond_to_complaint` (`registry/community.ts:1748`) - mitigation.
- Not applicable by design: donation and trade (water bodies are not in
  `DONATION_COUNTERPARTY_KINDS` or `TRADE_COUNTERPARTY_KINDS`,
  `engine/community.ts:94-102`), and leases (the creek is not a lessor).

## Stage 3 - Standing and effect

**Verdict: fully functional (standing), with a read-path gap.**

- `DEFAULT_REPUTATION_SCORE`, `reputationBand`, `reputationPriceMultiplier`,
  `reputationTermsMultiplier`, `adjustReputation` (`engine/reputation.ts:55,99-117,208-260`).
- `adjustNeighbourStanding` (`engine/community.ts:570-600`) persists and clamps
  the creek's standing; complaint deltas are mirrored to the reputation graph
  (`engine/community.ts:627-678`).
- Standing is consequential for the creek through drift complaint penalties and
  `respond_to_complaint` mitigation; the neighbour's standing also feeds
  `communityReport.band`.
- Gap: `get_reputation('neighbour-creek')` does not resolve the neighbour prefix
  and returns a neutral default record instead of the persisted standing - NC-M3.

## Evidence matrix

| Stage | Tool | Registration | Handler | Mutation | Persisted | Observation | Evidence |
|---|---|---|---|---|---|---|---|
| 1 | `get_community` | `registry/community.ts:486` | `communityReport` | none | `neighbours[]` | per-neighbour row | source-verified |
| 2 | `spray_field`, `get_drift_risk`, `apply_manure`, `respond_to_complaint` | `registry/field-work.ts:370`; `registry/community.ts:1864,1748`; `registry/manure.ts` | same | complaints, standing | `neighbours`, notices | `get_community`, drift risk | source-verified |
| 3 | `get_reputation` | `registry/community.ts:417` | neighbour branch `:425-450` | `adjustReputation` | reputation graph + neighbour row | band, terms | source-verified |
