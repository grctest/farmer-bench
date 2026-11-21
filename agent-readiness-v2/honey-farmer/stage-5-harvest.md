# Stage 5 — Harvest

Harvest converts colony honey into a graded, capacity-checked inventory lot. This stage checks the quality/capacity gates and how much of the harvest machinery actually changes state.

## Intended behavior (lat.md)

- `lat.md/enterprise-economics.md#Apiary quality` lists `honeyGrade`, `extractionLabour`, `forageIndex` and `buyerChannelGate`, with `HONEY_EXTRACTION_KG_PER_WORKER_DAY` throughput (`src/farmbench/engine/apiary-quality.ts:12`).
- `lat.md/livestock.md#Apiary` names `harvestCapacity`, `buyerStanding`, oversupply discount and carryover cost.
- `lat.md/tool-domains.md#Bee and apiary actions` lists `grade`, `extraction`, `storage`, `forage` as distinct bee actions.

## What works now

- **`manage_bees harvest` is a real settlement.** `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:23-289`) requires the `evening` phase (`:29-35`), excludes rented colonies (`:36-43`), blocks colonies inside Varroa withdrawal with `LABEL_VIOLATION` (`:44-66`), checks the `honey_extracted` catalog product (`:67-80`), applies `harvestCapacity` (`:114-121`), charges extraction labour (`:141-152`), grades each colony (`:162-167`), persists buyer standing and chain audit (`:168-213`), reduces colony honey (`:181`), **mints a real inventory lot** (`:234-243`), posts inventory/labour ledger entries and recomputes cash from the ledger (`:215-249`), and calls `recordChainAudit` (`:230-257`).
- **Capacity gates are live.** `harvestCapacity` (`apiary-quality.ts:477-509`) uses per-colony booked extraction/storage from apiary seams or farm defaults (200 kg / 500 kg); the handler reports `capacityBound`, `unharvestedKg` and `CAPACITY_EXCEEDED` (`registry-apiary-harvest.ts:260-287`).
- **Quality/withdrawal gates are live.** `honeyGrade` (`apiary-quality.ts:45-89`) grades A/B/C/processing from moisture, purity, crystallisation and residue; a forced treatment with supers on sets `chemicalResidueViolation`, which forces `processing` at harvest (`registry-apiary-harvest.ts:162-167`).
- **Seed-1 harvest verified.** Four-hive no-contract run: at day 240 evening, `harvest(moisturePct:17.5)` → `OK`, lot `HNY-0-240-evening-702`, `quantity:100 lb`, `valueCents:50,000`, grade `A` on all colonies. Re-running with `moisturePct:25` produced the same lot value/quantity but grade `processing` on all colonies.
- **Forage/siting helpers are seeded and pure.** `forageIndex` (`apiary-quality.ts:181-215`) and `geographyForageFactor` (`:288-314`) are reachable via `manage_bees forage`.

## What is broken or missing now

1. **Four of the five advertised harvest actions are read-only advisories (HF-8).** `manageBeesGrade` (`registry-livestock-bees-actions.ts:1122-1148`), `manageBeesExtraction` (`:1150-1169`), `manageBeesStorage` (`:1171-1190`) and `manageBeesForage` (`:1192-1239`) return `{state, code:'OK', data}` with no mutation. Seed-1 probe after harvest: calling all four left the inventory and ledger unchanged. Only `harvest` and `standing` mutate. An agent reading `lat.md/tool-domains.md#Bee and apiary actions` will expect `extraction`/`storage` to reserve capacity; they do not.
2. **Oversupply discount and carryover still never post (HF-9b).** `resolveHoneyOversupply` (`src/farmbench/engine/bees.ts`) is consumed only by `honeyStorageEconomics` (`registry-apiary-upkeep.ts:261-292`), which feeds the advisory `manageBeesStorage`. `HONEY_OVERSUPPLY_DISCOUNT_SHARE` and `HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK` remain pure-reporting constants; no storage cost or discount reaches the ledger.
3. **Harvest lot value is base-price only (HF-9a boundary).** The lot is valued at `quantityLb * product.base_price.amount_cents` (`registry-apiary-harvest.ts:123-125`), i.e. 500¢/lb for both grade A and processing. This is intentional now because grade is applied at **sale** (see `stage-6-sale-and-profit.md`), but it means the inventory asset is not grade-adjusted.
4. **Buyer standing is still self-reported (HF-10).** `manageBeesStanding` (`registry-livestock-bees-actions.ts:1241-1303`) writes caller-supplied `deliveredContracts`, `missedContracts`, `residueViolations` and `yearsTrading` straight onto every colony, letting an agent set itself to `preferred`.
5. **Default standing is `watch`, capping a sale at 100 lb.** `buyerStanding(0,0,0,1)` scores 54 → `watch` (`apiary-quality.ts:226-285`); the sale gate maps `watch` to 100 lb (`registry-livestock-sales.ts:393-399`). The seed-1 100 lb harvest fit in one `sell_product` call, but larger harvests must be split; settlement never increments delivered contracts (stage 4).
6. **Inventory product note contradicts code.** `src/farmbench/catalog/data/products/livestock.json` says honey has "no grade degradation is modeled" while `dryStorageSuitability` (`apiary-quality.ts:120-175`) models grade loss. Minor documentation drift.

## Exact fixes

- Make `extraction`/`storage` reserve booked capacity and post a labour/storage ledger entry, or rename them `get_extraction_plan`/`get_storage_plan` with `readOnly: true` and correct `lat.md/tool-domains.md#Bee and apiary actions`.
- Post `resolveHoneyOversupply().storageCostCents` and `discountCents` to the ledger when carryover/oversupply actually occurs, and carry grade on the inventory lot (`registry-apiary-harvest.ts:234-243`) so the asset value matches the sale price.
- Derive standing inputs from settled `apiaryContracts` and residue history in `createApiarySystem`, and make `manage_bees standing` a read-only report (`registry-livestock-bees-actions.ts:1241-1303`).
- Reconcile the honey product note with `dryStorageSuitability`.
