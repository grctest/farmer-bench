# Verification - neighbour orchard

## Fixed setup
Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

## Verified from source
- Catalog identity: 45 acres pumpkin, 1.2 km east, `sensitive_crop: true`, standing 50.
- Discovery through `get_community`/`get_drift_risk`; trade/complaint/equipment interactions accept
  the `farm` kind.
- Bounded, persisted standing and the mirrored `neighbour:<id>` reputation write.
- Drift geometry uses distance, bearing and sensitive-crop flags; a completed spray can file a
  bounded complaint.
- Clamping and specific unknown-id rejection.

## Could not verify
- A dispatcher path succeeding or a 365-day economic result.
- That the reputation-graph helpers are intended to be the pricing authority for neighbours.

## Queries used
`rg "neighbour-orchard|neighbour-foodbank|neighbour-coop"`, `rg "npc-prairie|npc_farm|npc-"`,
`rg "recordDriftComplaint|neighbourIsDriftExposed|nearestSensitiveNeighbour|communityStandingMultiplier|communityTermsMultiplier"`.

## Evidence classes
source-verified: all stage claims and findings. committed-artifact: none. runtime-probed: none.
historical: none relied upon.

## Enhancement pass

Re-verified against current source (no run, no dispatcher, no lat CLI):

- ORC-M1 confirmed: neighbour trade prices from `neighbour.standing` via
  `communityStandingMultiplier`/`communityTermsMultiplier` (`src/farmbench/tools/registry/community.ts:902-911`,
  `:1005-1011`, `:171-181`); the `neighbour:<id>` reputation record is written by tool paths but not
  read for pricing, and `get_reputation` masks it with the row (`:420-447`).
- ORC-M2 confirmed: `get_drift_risk` describes caller wind as advisory (`:1829`) yet lets it override
  `dailyWeather` (`:1833-1846`), and the reported risk/decision use the override (`:1842-1855`).
- ORC-L1 invalidated: `src/farmbench/engine/scenario.ts:806-810` pre-seeds every `neighbour:<id>`
  reputation record at opening.
- ORC-L2 confirmed: `src/farmbench/engine/community.ts:893` labels the sale multiplier as
  `termsMultiplier`; no consumer exists.
- NEW-01: `recordNeighbourComplaint` (`src/farmbench/engine/community.ts:625-642`) never mirrors the
  graph; drift (`:861-896`), Night (`:1370-1468`), bees (`bees.ts:1801-1811`) and livestock
  (`livestock-husbandry.ts:1732-1736`) all bypass the tool-layer mirror.

Could not re-verify: runtime drift draws, second season, 365-day terminal state, orchard profitability.
Runtime not re-probed.

Queries used: grep `mirrorNeighbourStanding|recordCommunityReputation`, `recordNeighbourComplaint|recordComplaint(`,
`termsMultiplier`, `chain\.termsMultiplier|DriftComplaintChain`, `neighbour:`; direct reads of the cited files.

Evidence-class summary: source-verified for all material claims above; committed-artifact 0;
runtime-probed 0; historical 0.
