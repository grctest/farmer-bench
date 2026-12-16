# Stage 2 — Balancing

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do `manage_livestock action=minerals` (aliases `mineral`/`mineral_supplement`/`supplement_minerals`) validate `inventoryLotId`, positive `quantityKg` and accepted products, debit inventory, clear deficiencies, change health and feed Night reserve consumption?

## Trace

| Element | Value |
|---|---|
| Public tool | `manage_livestock` minerals actions (`src/farmbench/tools/livestock/registry-livestock-followups.ts`, lines ~681-870) |
| Engine | `src/farmbench/engine/livestock-nutrition.ts#supplementMinerals` (238), `#mineralBalancingDose` (316), `#applyMineralTick` (163) |
| Products | `mineral-mix` (cattle bag) and `sheep-mineral` accepted; species scope governs copper |
| Units | `quantityKg` positive; inventory debited by the same kg |
| Night | `applyMineralTick` runs in the herd tick and consumes reserves
| Persisted state | `herd.minerals.inventoryKg`, flags |
| Observation | `mineralStatus` after the dose
| Ledger/NAV | inventory consumption valued at lot cost; no mint
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
