# Stage 2 - Best and worst relations and assignment of trades

Stage verdict: **Partially functional**.

Standing maps to a visible band and moves trade prices, and both the neighbour and the NPC farm have distinct, visible behaviour. A bad relationship worsens terms but never refuses a trade.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Band | [[src/farmbench/engine/community.ts#communityStandingBand]] (132-139): ally >= 85, friendly >= 65, neutral >= 35, strained >= 15, hostile < 15. |
| Trade price | `trade_with_neighbour` prices through `neighbourPriceCents` (registry/community.ts:171-181): sell uses [[src/farmbench/engine/community.ts#communityStandingMultiplier]] (141-144) = 0.95 + standing/1000; buy uses [[src/farmbench/engine/community.ts#communityTermsMultiplier]] (146-153) = 1 - (standing-50)/1000. |
| Terms effect | At standing 0 vs 100: sell 95% vs 105%; buy 105% vs 95% - a bounded +/-5% band. |
| Refusal | None on standing; trade refuses only unknown neighbour, invalid kind (`TRADE_COUNTERPARTY_KINDS`, community.ts:99-102), unknown product, bad quantity, insufficient funds/inventory, or sale gates. |
| Neighbour participates | `get_community` row; complaint and trade history on the neighbour. |
| NPC participates | Competitor arena advances daily and books elevator slots (competitor-arena.ts:95-160, 270-330); exposed by the arena tools. |

## Findings

- **NF-04 (Low)** - low standing is a price surcharge only; there is no hostile refusal.
