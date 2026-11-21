# Stage 5 — Culling

## Intended behavior

`lat.md/livestock-systems.md#Genetics and breeding` cites `cullValueCents` pricing culls and `replacementRate` setting cull-and-replace pressure. `lat.md/livestock-systems.md#Welfare and husbandry` says `arrivalStandstill` blocks quick resale. `lat.md/livestock-systems.md#Disease and health` and `lat.md/compliance-trade.md#Food safety` describe withdrawal/quarantine sale gates; `lat.md/livestock-systems.md#Movement, processing, and reportables` covers movement records. An agent should cull on value, respect the six-day arrival standstill, and pass sale gates on improved animals.

## What works now

- `cullValueCents` and `defaultCullPriceCentsPerHead` (`src/farmbench/engine/livestock-breeding.ts:78-155`) derive per-head value from weight × condition × feed price and are live in `manage_livestock auction` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:94-116,199-229`) and `cull_livestock` (`src/farmbench/tools/registry/animal-care.ts:688-706`). Caller price marks are ignored and reported in `ignoredArgs`.
- `arrivalStandstill` (`src/farmbench/engine/livestock-husbandry.ts:841-897`, 6 days) is enforced in `manage_livestock sell` (`registry-livestock.ts:1248-1264`) and `manage_livestock auction` (`registry-livestock-depth.ts:215-228`).
- `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1165-1214`) enforces per-cohort/per-animal withdrawal and is called by `sell`, `auction`, `cull_livestock`, `send_to_processing`, and markets (`registry-livestock.ts:686,1293`, `animal-care.ts:627,826`, `registry/markets.ts:1426`).
- `cull_livestock` removes head, records a `sale` movement, marks genetics rows `culled`, and posts a balanced `cash` debit / `livestock_sales` credit (`animal-care.ts:93-149,707-749`). Probe: cull of a purchased dairy cow returned `OK`, `priceCentsPerHead:131692`, `payoutCents:127741`, `priceSource:'cull-value-default'`.
- Auction value uses catalog meat price × live weight × dressing share (`:94-116`), so cull revenue settles from data rather than caller assertions.

## What is broken / missing now

1. **`cull_livestock` bypasses the arrival standstill** (BG-08). Its handler (`src/farmbench/tools/registry/animal-care.ts:583-749`) calls `saleGateForHerd` but not `arrivalStandstill`, `herdQuarantined`, or `checkLivestockSaleAllowed`, unlike `sell`/`auction` (`registry-livestock.ts:1250-1301`). Seed-1 probe: `cull_livestock` on a herd purchased the same day returned `OK` with a $1,277 payout instead of `STANDSTILL_BLOCK`.
2. **No genetics premium on an improved animal.** Sale value is `weight × condition × price`, never EPD or inbreeding (`defaultCullPriceCentsPerHead`, `livestock-breeding.ts:136-155`; cull/auction handlers above). A genetically superior, low-inbreeding animal sells for the same per-head price as an unimproved one of equal condition/weight. (BG-13)
3. **No replacement-rate pressure.** `replacementRate`/`DEFAULT_REPLACEMENT_RATES` (`livestock-genetics.ts:18-23,251-267`) have no callers, so no tool tells the agent how many head it should cull to sustain the herd. (BG-12)
4. **Culled genetics rows carry no EPD.** `cull_livestock` appends `role:'offspring', status:'culled'` records with no `epds` or `inbreedingCoefficient` (`animal-care.ts:719-728`), so the ledger cannot show what genetic value was removed.
5. **Inconsistent sale gates across paths.** `manage_livestock sell`/`auction` check standstill + quarantine + withdrawal + cohort gate; `cull_livestock` checks only the cohort gate; `animal-care.ts:835-842` applies quarantine/withdrawal only in a different (processing) handler. A genetics farmer can route around a block by choosing a different tool. (BG-08)

## Exact fixes

- Add the same gate chain to `cull_livestock` as to `sell`/`auction`: call `arrivalStandstill(herd.movements, clockOrdinal)`, `herdQuarantined(herd)`, and `checkLivestockSaleAllowed(...)` before `removeHead`, returning the published codes.
- Give `cull_livestock` the `cullClass`/`monthsLate` curve that `sell` uses (`registry-livestock.ts:1212-1225`) so cull timing is an economic decision, and copy the animal's EPD/inbreeding onto the `culled` genetics row.
- Wire `replacementRate` into `getGeneticsStatus` and publish a `replacementTargetHead` so the agent sees cull pressure; optionally apply a published, catalog-backed EPD premium in `defaultCullPriceCentsPerHead`/auction book value so genetic gain reaches cash.

## Findings

BG-08, BG-12, BG-13.
