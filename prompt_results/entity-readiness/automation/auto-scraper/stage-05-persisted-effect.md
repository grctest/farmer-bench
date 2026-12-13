# Stage 5 - Effect on persisted state

**Verdict: Partially functional. AS-H1 (High): the only effect destroys manure mass.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Branch dispatches | Pass | source-verified | `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` (801-847) -> `autoScraping` (814-815) |
| Real persisted mutation | Pass | source-verified | `herd.manureKg` multiplied by 0.6, new livestock array returned (339-366, especially 349-358) |
| Not a message-only effect | Pass | source-verified | `state.livestock` is rewritten (351-358) |
| Manure has value | source-verified | `manure-storage.ts#herdManureKg` (392-400); storage fill `advanceManureStorageNight` (558-575) uses `manureReconciliation().fillKg = herdKg - lastHerdKg` (444-461); field application reads the pool (`tools/registry/manure.ts:255-278`); paid removal prices it (`tools/livestock/registry-livestock.ts:3095+`) |
| Scraped mass has a destination | **Fail** | source-verified | no storage credit, no `removeManureFromPool`, no `massLedger` entry in `autoScraping` (339-366) |
| Hygiene/health benefit modeled | **Fail** | source-verified | no manure-linked health/bedding penalty exists to offset; the only bedding inputs are `beddingConditionPct`/staleness (`livestock-tick.ts:1045-1047,569-583`) |
| Reconciliation stays consistent | **Partial** | source-verified | `manureStorageLastHerdKg` is the previous Night's snapshot (`manure-storage.ts:696`); a scraper cut can leave `herdKg < lastHerdKg`, so `fillKg` clamps to 0 (444-461) until the pool regrows |

## Why this is High

The scraper costs 4,000,000 c and 240,000 c/yr. Every Night it permanently removes 40% of the herd manure pool. That pool is the single authority feeding manure storage (`manureReconciliation`), field nutrient application and paid removal. There is no transfer to storage and no modeled hygiene benefit, so the asset's net modeled contribution is negative and its advertised "scrape the barn" function is not represented.

## Fix

`src/farmbench/engine/automation-effects.ts#autoScraping`: route the scraped share through the existing seam instead of discarding it - `removeManureFromPool(state, scrapedKg, herd.id)` plus a matching storage/mass-ledger credit (or a documented pit facility) - and/or add the housing-hygiene benefit the asset is supposed to buy. Keep `manureStorageLastHerdKg` reconciled.

- Positive regression: 100 kg in the pool with storage headroom -> pool 60 kg and storage +40 kg (mass ledger balanced); or bedding/health improves at the same pool level.
- Negative regression: no storage facility -> the scraper leaves the pool unchanged and emits a note naming the enabling tool, instead of silently deleting mass.

## Related low items

- **AS-L6:** an unlinked scraper cleans every herd (`scopedHerds` fallback, 81-90). Document the scope or require `linkedId`.
