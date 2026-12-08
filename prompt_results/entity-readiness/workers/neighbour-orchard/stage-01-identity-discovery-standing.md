# Stages 1-3: identity, discovery/interaction, standing effect

## Evidence matrix

| Stage | Tool & schema | Registration | Handler | Mutation | State/invariant | Observation | Source | Evidence |
|---|---|---|---|---|---|---|---|---|
| 1 Identity | `get_community`, `get_reputation{counterpartyId}` | community, `*` | `communityReport`; get_reputation | none | catalog `neighbours[]`; `neighbour:<id>` rep seeded at opening (`scenario.ts:806-810`) | id/name/kind/acres/crop/distance/bearing/sensitive | `neighbours.json:16-27`; `catalog/community.ts:38-53`; `reputation.ts:420-427` | source-verified (enhancement pass: seed corrected from "on write") |
| 2 Discovery/interaction | `trade_with_neighbour`, `file_complaint`, `get_drift_risk`, `share_equipment` | community, `M/A/E` | `registry/community.ts` | trade cash/inventory; complaint standing | `TRADE_COUNTERPARTY_KINDS` includes `farm` | neighbour listed in `get_community`/`get_drift_risk` | `community.ts:99-102`; `registry/community.ts:857-1132,1565-1621,1821-1873` | source-verified |
| 3 Standing effect | `trade_with_neighbour` | community | `neighbourPriceCents` | `adjustNeighbourStanding` | bounded 0..100 | price via `communityStandingMultiplier` | `registry/community.ts:171-181,902-911,1005-1011`; `community.ts:142-153` | source-verified |

## Trace

- The catalog seeds one `neighbour-orchard` with the stated attributes and the loader rejects
  duplicates (`neighbours.json:16-27`; `catalog/community.ts:38-53`). State is persisted, not a
  display name.
- Discovery: `get_community` returns every neighbour with band, distance, bearing and flags
  (`community.ts:475-567`); `get_drift_risk` includes the full neighbour list
  (`registry/community.ts:1867`).
- Interaction: because the orchard is a `farm`, `trade_with_neighbour` accepts it
  (`community.ts:99-102`); `file_complaint`, `share_equipment` and `get_drift_risk` also accept it.
- Standing: sale price uses `communityStandingMultiplier(standing)` (0.95..1.05) and purchase uses
  `communityTermsMultiplier` (`registry/community.ts:171-181`). Deltas go through
  `adjustNeighbourStanding`, which clamps to 0..100 and stamps the interaction day
  (`community.ts:570-593`).
- `reputationPriceMultiplier`, `reputationTermsMultiplier` and `adjustReputation` exist and are used
  elsewhere, but the orchard trade does not read them - see ORC-M1.
