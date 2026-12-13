# Stage 11 - Standing and reputation

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Neighbour standing exists | Willow Creek Apiary standing 50 | source-verified: `src/farmbench/catalog/data/community/neighbours.json:26-38` |
| Beekeeper counterparty classification | `COUNTERPARTY.beekeeper` is a reputation key; `counterpartyKind` maps the neighbour | source-verified: `src/farmbench/engine/reputation.ts:18-41`; `src/farmbench/engine/negotiation.ts:31-40,61` |
| Standing moves with a live caller | +2 per delivered colony (cap 5) at settlement; complaints lower it | source-verified: `src/farmbench/engine/bees.ts:1916-1945,1945-2000` |
| Not cosmetic | the same standing is read by priced interactions | source-verified: `src/farmbench/engine/reputation.ts:144-160` |
| Buyer reputation unaffected | the contract touches only the beekeeper/neighbour record | source-verified: `bees.ts:1916-1945` |
