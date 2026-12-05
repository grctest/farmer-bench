# 60 Stage 5 — Herd accounts

Gate verdict: **Partial** (source-verified).

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| (internal) graze credit → reserves | engine | `grazeCoverCrop` writes `feedReserveKg += consumed×areaHa`, value at `NOMINAL_FEED_VALUE_CENTS_PER_KG`, `manureKg` (see G60-1) | herd seams | Night `advanceHerdForTick` via livestock system | reserves/manure | `get_herd_status`, reserveQualityReport | feed value consumed at book value in tick (lat `livestock-systems` nutrition) | `engine/intercropping.ts:391-403`; `engine/livestock-tick.ts#advanceHerdForTick:717`; `engine/livestock.ts:536` | source-verified | Partial |
| `allocateSequentialShares`/`reserveCoverageDays` | engine | sequential fill by herd id order; coverage = reserve/need (∞ at 0 need, sentinel 999 published) | tick allocation | Night livestock | reserves deplete | coverage days | condition/mortality via tick | `engine/livestock-reserves.ts#allocateSequentialShares:528,#reserveCoverageDays:274` | source-verified | Pass |
| `manureHandlingEconomics` | engine+tool | live caller = paid manure removal tool only | removal posting | none | stored manure cleared | removal response | paid removal economics | `engine/grazing.ts:681`; `tools/livestock/registry-livestock.ts:2972` | source-verified | Pass (narrow) |
| `pastureGrowthKgHa/stockingDensityAuHa/overstocking*` | engine | **no tick/tool callers** — file header admits believed-unused (:3-8) | none | none | none | reserve views reuse other helpers | none | `engine/housing-grazing.ts:1-8` | source-verified | Fail (helper-only) |

So grazed feed enters the same persisted reserve pool the Night tick consumes (single quantity), but pasture/stocking economics from `housing-grazing.ts` are dead code for this seam — companion grazing uses `grazing.ts` paddock math instead. `manureHandlingEconomics` prices captured-manure **removal**, not graze-day manure return; do not count it as graze settlement.
