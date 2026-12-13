# Stage 3 - Standing as the gating credential, and reputation

Stage verdict: **Partially functional**.

Standing is a bounded, persisted working value with no friendship credential, and each change is mirrored into the reputation store. But the neighbour is not a member of the published `COUNTERPARTY` vocabulary and its counterparty kind is `unknown`.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Bounded delta | [[src/farmbench/engine/community.ts#adjustNeighbourStanding]] (570-593): finite delta, 0..100 clamp, stamps the interaction day; unknown id returns unchanged.
| No caller-set standing | `trade_with_neighbour` derives the price from standing and only mirrors +1 after settlement (`mirrorNeighbourStanding`, registry/community.ts:157-169); no tool accepts a standing argument.
| Complaints | [[src/farmbench/engine/community.ts#recordNeighbourComplaint]] (650-678): bounded negative delta from the complaint kind/magnitude, increments `complaints`, mirrors reputation.
| Reputation | `recordCommunityReputation` keys `neighbour:<id>` (reputation.ts:459-473); `reputationReport` lists all counterparties (475-500).
| Counterparty kind | [[src/farmbench/engine/negotiation.ts#counterpartyKind]] (31-66) has no neighbour branch - `neighbour-hansen` -> `unknown`, `npc-hansen` -> `npc_farm`.
| COUNTERPARTY keys | [[src/farmbench/engine/reputation.ts#COUNTERPARTY]] (18-42) lists elevator, landlord, vet, beekeeper, coop, ... but no neighbour key.

## Findings

- **NF-03 (Low)** - the neighbour is a counterparty in practice but not in `counterpartyKind` or `COUNTERPARTY`.
