# Stage 01 - Identity, discovery and standing (stages 1-3)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 1 - Identity and catalog

**Verdict: fully functional.**

- `src/farmbench/catalog/data/community/neighbours.json:49-58` declares
  `neighbour-town`, "Milltown", kind `town`, 2.5 km south, standing 50.
- Loaded by `loadCommunityCatalog` (`catalog/community.ts:9`) with unique-id
  validation (`:39-53`) and persisted by `createNeighbourState`
  (`engine/community.ts:202-235`).
- `DONATION_COUNTERPARTY_KINDS` includes `town` (`engine/community.ts:94-97`);
  the reputation key is the derived `neighbour:neighbour-town`
  (`engine/reputation.ts:459-473`). There is no static `COUNTERPARTY` entry and
  no sale channel aliases the town.

## Stage 2 - Discovery and interaction

**Verdict: fully functional.**

- Discovery: `get_community` -> `communityReport`
  (`registry/community.ts:486`; `engine/community.ts:476-560`).
- The documented interaction is donation: `donate`
  (`registry/community.ts:1380`), which accepts the town, enforces
  `TOWN_DONATION_MAX_DISTANCE_KM` = 5 against 2.5 km
  (`engine/community.ts:104,301`), and requires an owner-authorized `actingAs`.
- `trade_with_neighbour` refuses the town (`TRADE_COUNTERPARTY_KINDS` is
  `farm`/`beekeeper`, `engine/community.ts:99-102`), which is coherent: the town
  is a donation recipient, not a buyer.
- No lease exists with the town: it is not in `landlords.json` and is not a
  `landlordId`.

## Stage 3 - Standing and effect

**Verdict: partially functional.**

- `DEFAULT_REPUTATION_SCORE` 50, `reputationBand`, `reputationPriceMultiplier`,
  `reputationTermsMultiplier`, `adjustReputation`
  (`engine/reputation.ts:55,99-117,208-260`) exist and are bounded/persisted.
- `adjustNeighbourStanding` (`engine/community.ts:570-600`) persists the town's
  standing; donations mirror into `neighbour:neighbour-town`
  (`registry/community.ts:323-395`).
- Gap: no interaction prices the town's standing. The town is not a buyer or
  trader, and donated standing is explicitly neutralized in NAV
  (`engine/scoring.ts:663-688`). Standing changes only display and the
  averaged community hint, so "standing changes price/terms" is structurally
  empty for this entity - TWN-M1.

## Evidence matrix

| Stage | Tool | Registration | Handler | Mutation | Persisted | Observation | Evidence |
|---|---|---|---|---|---|---|---|
| 1 | `get_community` | `registry/community.ts:486` | `communityReport` | none | `neighbours[]` | per-neighbour row | source-verified |
| 2 | `donate` | `registry/community.ts:1380` | same | inventory/cash | `foodBank.donations` | `get_community` intake | source-verified |
| 3 | `donate`, `get_reputation` | `:1380`, `:417` | `commitDonation` `:323` | `adjustNeighbourStanding` | `neighbours[].standing`, reputation graph | band, `pricedStanding` | source-verified |
