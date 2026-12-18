# Stage 6 - Sales

**Audit header:** seed `1` (designated) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · persona: beef cow-calf + alfalfa/cover forage · source-only, runtime **not re-probed**.

## The seam being traced

Both outputs must settle separately through their proper outlets without cross-contaminating
lots or bypassing withdrawal, lien or quality gates:

- crop/forage output: `sell_forage` (hay/silage kg lots), `sell_spot` / `settle_elevator` (grain);
- cattle output: `manage_livestock action=sell` (live head) or `send_to_processing`, and
  `sell_product` (livestock products).

## Evidence matrix

| Step | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Sell forage | `sell_forage` (`product`, `quantityKg`, optional `lotId`, `cropId`) | one entry, `markets`, `M/A/E` | inline in `marketsToolEntries` | gate checks (hold, lien, contract review, wet bale) → `settledLotPriceCents` → `sellSpotLot` consumes inventory, posts cash | none | inventory lot; `ForageLotRecord` is **not** updated until the Night pass (F-05) | refusals carry codes and enabling tools | cash debit / crop_sales credit | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`sell_forage` case) | source-verified |
| Spot sale | `sell_spot` (`product`, `quantity`, optional `lotId`, `scheduleHaul`, `signalRef`) | one entry, `markets` | `sellSpotToolEntries` → engine | `adviceSalePriceMultiplier` from fresh signal → `sellSpotLot` | Night delivery/contract settlement | lot quality, reservations (`haulReservedQuantity`, `cropShareReservedQuantity`), graded-lot shelf life | `STALE_ADVICE`/`UNKNOWN_ID` before cash; refusal codes | cash/crop_sales, fees | `src/farmbench/engine/markets.ts#sellSpotLot` | source-verified |
| Elevator | `schedule_delivery`, `haul_load`, `settle_elevator` | logistics group | handlers | bushel-only gate, same-day booking, engine price; caller price keys are ignored on the hauled-ticket path (committed-artifact) | Night | booking and received lot id `L-<order>-ELEV` once-keyed | queue/throughput readouts | freight, handling, cash | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` | source-verified (handler exists); price-ignore detail committed-artifact |
| Inventory consume | engine helper | - | - | removes lot at zero, pro-rates value | - | inventory lot identity | - | - | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | source-verified |
| Sell product | `sell_product` (`product`, `quantity`) | one entry, `markets` | `sellLivestockProduct` | livestock sale gate (withdrawal, quarantine, standstill, clinical sickness, deadstock, traceability) before head/value/cash; honey hold; finished-good gate | Night pickups for processor channel | lot lineage, weaned premium consumed, `processedLotProvenance` | refusal codes with enabling tool | cash / livestock_sales | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified |
| Honey path (out of persona) | `manage_bees action=harvest` → `sell_product` | apiary group | `harvestApiaryHoney` | harvest mints a graded honey lot with worst-of grade and hold tick; sale re-checks hold | evening harvest only, once/day | apiary grade/storage/buyer standing; chain audit rows | `get_apiary_quality` | inventory/livestock_sales at harvest; cash at sale | `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`, `src/farmbench/engine/apiary-quality.ts#honeyGrade` | source-verified |
| Score | end of run | - | `scoreFarmRun` | folds NAV both bases | season/runner | result record validation | report | holding/forced NAV, profit | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |

## Gate analysis

- **Cross-contamination.** `sell_forage` settles a named (or first matching) kg lot by id through
  `sellSpotLot`, which refuses a lot whose product does not match the named crop and refuses
  non-bushel lots at bushel-only outlets. The lot is consumed, not relabelled.
- **Withdrawal / lien / quality.** Forage sales run `lotConsumptionBlock`, `lienSaleGuard`,
  `contractReviewBlock` and the wet-bale combustion gate. Livestock-product sales run the single
  `livestockSaleGate` and the honey hold. Grain sales run the shared persisted hold/quality path
  (`market-sale-paths.ts#saleRefusalFor`, `#CROP_QUALITY_REFUSED_CODE`).
- **Caller prices.** `sell_forage` ignores caller price keys and settles from the canonical lot
  reader; `sell_spot` clamps caller price unless the price is engine-derived; `settle_elevator`
  echoes caller price/basis/premium as ignored.
- **NAV.** Inventory is marked at lot value before sale; the sale moves it to cash at settled
  price, so profit reflects the realized price, not a second mark.

## Findings

### F-05 (Low) - sold/consumed forage stays in the lot book until the Night pass

`sell_forage` calls `sellSpotLot`, which consumes the inventory row, but never updates the
matching `ForageLotRecord`. `ForageLotRecord.depleted`/`quantityKg` are only reconciled in
`advanceForageNight` (`trackedKg = min(lot.quantityKg, held.quantity)`). Until the next Night:

- `baleForage`'s storage-capacity check (`occupiedKgFor`) still counts the sold kilograms, so a
  bale can be refused `STORAGE_FULL` after the agent made room;
- `MAX_FORAGE_LOTS` still counts the sold lot;
- `forageAlerts` still raises `FORAGE_COMBUSTION` for the sold lot.

`assertForageState` deliberately tolerates a retained record whose inventory row is gone
("a sold row may be gone while its record is retained"), so this does not corrupt state - it is an
intraday observation/capacity lag.

## Gate assessment

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass (source) | Each sale tool registered exactly once. |
| Reachable | Pass (source) | Sale outlets are phase `M/A/E` and ungated by domain. |
| Executed | Not verified | No run. |
| Effective | Pass (source) with F-05 lag | Settlement consumes persisted lot truth; one sale path cannot relabel a lot. |
| Observable / recoverable | Pass (source) | Refusals are specific codes with enabling tools; no destructive rejection. |
| Settled / durable | Pass (source) | Cash posts once; inventory identity is preserved; NAV moves once. |
| Repeatable / economical | Not verified | No run; reference-year artifact unprofitable on published seeds. |
