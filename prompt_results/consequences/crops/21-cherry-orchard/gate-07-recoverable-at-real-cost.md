# Gate 7 — Recoverable at real cost

**Verdict: Partially functional.** Prune, thin, harvest, sell, removal and paid disposal are
reachable, bounded and charged once; no action mints value. Recovery is incomplete for disease
(removal + replant only), and frost injury can be lowered for free across years.

| Trace field | Current source |
|---|---|
| Public tool / action | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`, `donate`, forced-sale / processing outlets, `repair_structure`, `pay_off_lien`. |
| Handler | `perennialBlockToolEntries` (registry lines 201–549); disposal wrappers in community/market-channels/value-added-processing registries. |
| Engine mutation | `applyBlockWork`, `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`. |
| Scheduler / Night caller | None for care recovery; Night weather can re-stamp injury (agronomy line 1370). |
| Persisted state | Care stamps, `cropLoadPct`, `frostInjuryPct`, `yieldHistory`, lot removal, structure removal, owner hours. |
| Observation | Care alerts name the enabling tool before the window closes; `perennialBlockView.nextTool`. |
| Buyer / disposal gate | `FRUIT_REFUSED_GRADES`, `FRUIT_DISPOSAL_COST_CENTS = 2,500`, `lienSaleGuard`, `lienSaleStatusForLot`. |
| Ledger / NAV | Prune/thin `labor`↔`cash`; harvest no posting; sale `cash`↔`crop_sales`; disposal `losses`↔`cash`; removal `cash`↔`equipment` at worn resale. |
| Evidence class | **source-verified**; no runtime probe. |

### Recovery actions and costs (source-derived)

| Action | Bound / charge | Residual state |
|---|---|---|
| Dormant prune | `max(1, round(acres×26,000))`; once per computed dormant season; only days 355–65; `labor` debit / `cash` credit | `lastPruneSeasonStartYear` stamped; clears `frostInjuryPct` to 0 and stamps `lastFrostInjuryYearIndex` **only if an injury stamp existed** (lines 556–559); yield history and block age retained |
| Thin | `max(1, round(acres×28,000))`; once per crop year; days 105–165; `cropLoadPct` validated 0–100 and rounded; same ledger pair | `lastThinYearIndex`/`lastThinDay` stamped; prior overload damage is replaced by the new load (a late thin within the year still helps) |
| Harvest | Owner hours 3; no cash posting; bearing gate and once-per-year field guard | One lot, real yield record, skipped-year backfill, `lastPerennialHarvestYearIndex` |
| Sell | `cash = lot.valueCents`, book value only; one `cash`/`crop_sales` posting; lot consumed by `consumeInventoryQuantity` | Lot removed; no grade or price can be upgraded by a caller |
| Disposal | 2,500¢ `losses` debit / `cash` credit; only refused grades accepted by the wrappers; lot consumed | Lot removed; no revenue minted |
| Remove | Salvage `max(0, structure.resaleValueCents)` minus same-year establishment-harvest charge; one `cash`/`equipment` posting if salvage > 0; lien guard | Block and structure removed; `lastPerennialRemovalYearIndex` and bounded history row persist; successor replant pressure retained |
| Repair structure | `repair_structure` can restore condition (outside this prompt's scope) | Structure NAV basis retained; no effect on block grade |

### Bounded / once-only proof

- Duplicate prune in the same dormant season → `PRECONDITION_FAILED` (line 533); duplicate thin in the same year → `PRECONDITION_FAILED` (line 585); duplicate harvest → `ALREADY_HARVESTED` / `DUPLICATE_LOT` → mapped to `PRECONDITION_FAILED` by the handler (registry lines 408–416); duplicate sale → `NO_SUCH_LOT` because the lot was consumed; duplicate removal → `NO_PERENNIAL_BLOCK` / `UNKNOWN_STRUCTURE`.
- `consumeInventoryQuantity` throws on unknown lots or overdraw (`storage-logistics.ts` lines 873–889), so a retry cannot double-remove or mint.
- Owner hours are charged only on success (`chargePerennialHours`), and the cap gate runs before the engine call, so a failed action costs neither hours nor cash.

### Recovery gaps

- No paid recovery writes disease pressure back to zero; `perennialBlockHealthFactor` keeps the
  drag until the block is removed and a fresh block established, and the successor inherits the
  removed disease through `orchardReplantSuccessorPressure`. **source-verified**.
- `recordBlockWinterInjury` overwrites `frostInjuryPct` with a later, possibly smaller value
  without a paid prune, so damage can partially heal for free. **source-verified** (finding F-04).
- A pruned block cannot be re-injured in the same crop year once `lastFrostInjuryYearIndex` equals
  that year (line 744), limiting repeated-exposure progression inside a year.

### Positive / negative regression pair

- **Positive:** a missed-prune bearing block pruned in the next valid dormant window posts exactly one `26,000¢×acres` labour/cash pair and its next harvest factor loses the ×0.85 term; a `sample` lot disposed once posts exactly 2,500¢ to `losses` and disappears.
- **Negative:** the same prune called twice posts one entry total; a harvested lot sold twice yields cash once and `NO_SUCH_LOT` on retry; a liened lot cannot be sold or removed without release; a clean block's prune posts a charge but does not fabricate yield history.
