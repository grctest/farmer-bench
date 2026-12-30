# Stage 2 — Raw supply

**Verdict: Partially functional** (source-verified; not runtime-probed).

Scope: grow/harvest raw crop lots, or use `manage_livestock` `collect` with `unit: kg` for raw
milk/meat; `store_grain`/`manage_storage` where relevant. The public supply path exists and mints
real, provenance-bearing raw lots; however there is no public path to buy arbitrary raw lots, and
finished goods cannot be stored in a temperature-controlled structure (VA-04).

## Evidence matrix

| Gate | Surface | Handler / engine | Lot identity, unit, provenance | Withdrawal / quality truth | Evidence |
|---|---|---|---|---|---|
| Exposed | `harvest_field` → `harvestToInventory` | `crop-operations.ts` / `harvest.ts:828` | mints a raw lot with `cropId`, catalog yield unit (`bu`/`lb`/`cwt`/`kg`), `valueCentsPerUnit`, `harvestReport`/`seedLotId` | quality factors stamped on the lot; effective grade resolved by `effectiveGradeForLot` at sale | source-verified |
| Exposed | `manage_livestock action=collect unit=kg` | `collectLivestock` (`tools/livestock/registry-livestock.ts:1200`) | `rawInput = rawInputProductId(productId)` (`value-added-processing.ts:252`): `milk`→`milk`, meat products→`meat`, produce→`produce`; `lotUnit = 'kg'`; `lotQuantity = max(1, round(stockUnits / LB_PER_KG))` (`registry-livestock.ts:1944-1948`) | `origin.herdId` persisted; milk grade/SCC/fat/protein stamped; `valueCents` keeps the catalog settlement value (ledger-neutral conversion) | source-verified |
| Exposed | `manage_livestock action=collect` raw meat | `RAW_MEAT_COLLECT_PRODUCTS` map (`registry-livestock.ts:445-453`) | only the species' mapped meat product (`graded-carcass`, `pork`, `lamb`, `meat-chicken`, `spent-hens`, `beef-calf`, `cull-cow`) may be collected as raw kg | draws the explicit per-product bucket only (`resolveProductUnitDraw(..., explicitOnly=true)`, `:461`); refuses empty bucket `INSUFFICIENT_INVENTORY` | source-verified |
| Exposed | `process_harvest_lot` input gate | `processHarvestLot` (`postharvest.ts:508`) | accepts a raw lot in any `rawLotQuantityKg`-supported unit (`kg`, `lb`, `cwt`) or a flower bunch lot; refuses already-graded/processed lots `ALREADY_GRADED` | refuses a pledged lot (`SALE_REQUIRES_LIEN_RELEASE`) and a crop-share-reserved lot | source-verified |
| Reachable | `process_value_added_batch` alias gate | `processValueAddedBatch` (`value-added-processing.ts:945`) | checks `rawInputProductId(source.productId)` + profile `inputAliases` (`:221-250`); unknown products → `UNKNOWN_PRODUCT` | refuses held/quarantined/unsound/residue-failed/traceability-failed/withdrawal lots via `lotGradeHoldQuarantineBlock`, `lienSaleStatusForLot`, `matchingWithdrawalActive` | source-verified |
| Reachable | `manage_storage` (bins / root storage) | `tools/registry/storage.ts` | bin/root storage routes accept grain bushel lots or root crop lots only | not a route for `processed_*` kg lots (see VA-04) | source-verified |

## Trace

1. **Crop supply.** `harvest_field` completes through `harvestToInventory`, which mints a raw lot
   with the crop's catalog unit and value basis. Produce crops accepted by the canning/freezing
   profiles (`potato`, `tomato`, `carrot`, `onion`, `cabbage`, `lettuce`, `pumpkin`, `sugar_beet`)
   map to input id `produce` through `PRODUCE_INPUT_IDS`; all four weight units used by harvest
   (`kg`, `lb`, `cwt`) convert through `RAW_UNIT_KG` (`value-added-processing.ts:262`). A `bu`
   corn lot is not an accepted input and is refused by the profile aliases.
2. **Milk supply.** `manage_livestock action=collect product=milk unit=kg` requires a dairy herd,
   passes the parlor/tank gate, dumps or refuses withdrawal-active and antibiotic-positive milk
   (`WITHDRAWAL_BLOCKED`, `ANTIBIOTIC_SCREEN_POSITIVE`), converts stock to whole kg
   (`lotQuantity = max(1, round(stockUnits / LB_PER_KG))`), mints a `milk` kg lot carrying
   `origin.herdId` and the persisted milk grade (fat/protein/SCC), at the catalog milk price.
3. **Raw meat supply.** Only the species' mapped meat product may be collected as `kg`
   (`RAW_MEAT_COLLECT_PRODUCTS`), drawn from the explicit per-product bucket — the agent cannot
   relabel eggs/wool or pull an arbitrary product pool. Empty buckets return
   `INSUFFICIENT_INVENTORY`.
4. **No free purchase path.** There is no tool that buys arbitrary raw food lots; supply is
   harvest or `collect`. That matches the prompt's instruction to prove the real supply path
   rather than assume arbitrary purchases.
5. **Provenance / withdrawal inheritance.** Collected lots persist `origin.herdId` and milk grade;
   harvested lots persist `harvestReport`/`seedLotId`. `processValueAddedBatch` probes
   `sourceHerdId` for withdrawals and inherits `sourceWithdrawalUntilTick` into the batch
   (`value-added-processing.ts:653-665`). Note the collected lot stores `origin.herdId` rather
   than top-level `sourceHerdId`, so the batch's withdrawal probe falls back to a species-wide
   conservative check (false positives possible, no evasion).
6. **Storage.** Grain bins and root storage accept raw grain/root lots; nothing accepts a
   `processed_*` kg lot (VA-04).

## Gaps

- Collected raw milk/meat lots do not carry a top-level `sourceHerdId`, so
  `sourceWithdrawalUntilTick` and `matchingWithdrawalActive` widen to every herd of the same
  species rather than the source herd. Conservative (never lets a withdrawn lot through) but
  creates avoidable blocks; fixing would be a Low change to `collectLivestock` (persist
  `sourceHerdId: herd.id` on the lot).
- No tool assigns a finished good to cold storage (VA-04).

