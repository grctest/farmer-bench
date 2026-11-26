# Stage 03 — Hauling, composting and land return — manure pit

Gate classification: **Executed Pass; Effective Partial (F-02, F-03, F-11, F-12)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: haul/sell share one handler with catalog price authority | `tools/registry/manure-storage.ts:98-138`; price from `catalog/products/livestock.json` (`manure`, 2¢/kg) else `MANURE_PROVISIONAL_CENTS_PER_KG = 1.2` |
| source-verified: loads/freight derived from `TRUCK_PAYLOAD_LB` | `manure-storage.ts#haulManure:503-505`, `#MANURE_KG_PER_LOAD:57`, `engine/elevator.ts#freightCostCents:79` |
| source-verified: integer kg drawdown and one haul record | `manure-storage.ts:509-524`, max `MAX_MANURE_HAULS = 24` at `:500-502` |
| source-verified: turn/cure constants and delegation | `manure-storage.ts:50-54`, `#buildCompostPile:574-623`, `#turnCompost:626-661`, `#applyFinishedCompost:664-714` → `engine/soil-amendments.ts#applySoilAmendment:99-160` |
| source-verified: finished share used only for nutrient math | `manure-storage.ts:680-686`; the full feedstock kg leaves the facility at `:610-613` |
| source-verified: sell lot re-priced without cost-basis posting | `tools/registry/manure.ts#sellBulkLot:90-116` |

## Full implementation trace

Public tool/action: `manage_manure action:haul|sell|pile|turn|apply`; `apply_manure` for direct herd→field application; `sell_bulk_lot` for the lot minted by `sell`.

Schema/registration: `manureStorageToolEntries` orders 19.1 and `manureToolEntries` 19/19.2; all handler keys (`kg`, `distanceKm`, `feedstockKg`, `windrowId`, `fieldId`, `inventoryLotId`, `qty`, aliases) are present in the closed fallback schema artifact.

Availability: M/A/E phase; `haul`/`pile` require a registered facility with `levelKg ≥ kg`; `turn`/`apply` require a windrow; no work order or machine capacity binding.

Handler → engine mutation: `haulManure` floors kg, computes freight and revenue, posts `pay()` (expense + revenue + cash net), appends a haul record, debits facility level, and on `sell:true` mints a `kg` inventory lot product `manure` valued at revenue. `buildCompostPile` moves integer feedstock from facility to a `CompostWindrowRecord` with `turnCount:0`, `cured:false`, cost 0. `turnCompost` increments `turnCount` with a 7-day minimum interval. `applyFinishedCompost` requires `cured`, calls `applySoilAmendment` (4200¢/acre `compost`, an `amendment` record) and separately `applyNutrients` with `calculateManureNutrients` for a hardcoded `beef_cow_calf` profile at `COMPOST_FINISHED_SHARE`, then removes the windrow.

Scheduler/Night: curing flips in `advanceManureStorageNight` (`finance-system.ts:147`); no scheduler work order binds hauling or turning.

Observation/alert: `status` lists windrow `turnCount`/`temperatureC`/`cured`; `manureAlerts` emits `manure:cured:<id>` once cured.

Ledger/NAV/settlement: haul posts balanced freight+revenue entries; the subsequent `sell_bulk_lot` posts a **second** `cash` debit / `other_income` credit with no inventory cost-basis entry — a double cash credit for the same kilograms (F-02).

Invariants: haul/windrow counts capped at 24/12; windrow `facilityId` must name a live facility.

Evidence class: source-verified; no runtime probe.

## Conclusion

Mass leaves the facility and N/P/K reaches the field, but the loop is not clean: direct `apply_manure` debits the facility twice (F-03), the sell path can pay twice (F-02), and 45% of feedstock mass is implicitly discarded by `COMPOST_FINISHED_SHARE` with no shrink accounting.
