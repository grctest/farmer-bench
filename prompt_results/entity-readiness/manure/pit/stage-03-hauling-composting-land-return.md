# Stage 3 — Hauling, composting and land return (`pit`)

All statements **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|---|
| Exposed | `manage_manure` actions `haul`, `sell`, `pile`, `turn`, `apply` with conditional required args; `sell_bulk_lot` in `manureToolEntries`. | `tools/registry/manure-storage.ts#manureStorageToolEntries` `:155-174`, `:261-365`; `tools/registry/manure.ts#manureToolEntries` `#sell_bulk_lot` `:925-934`. | source-verified | Pass |
| Reachable | Whole-kg integer quantities, facility/windrow ids, catalogue-or-provisional price, 24 hauls/year and 12 windrows caps, cash/freight check. | `manure-storage.ts#haulManure` `:747-859`; `#buildCompostPile` `:862-933`; `MAX_MANURE_HAULS=24`, `MAX_COMPOST_WINDROWS=12` `:111-113`. | source-verified | Pass |
| Executed | Haul draws from facility + herd pool, prices freight, credits sale once and mints a zero-book-value `saleSettled` lot; `sell_bulk_lot` retires it without a second credit. | `manure-storage.ts#haulManure` `:778-858`; `manure.ts#sellBulkLot` `:47-89`. | source-verified | Pass |
| Compost mechanics | `COMPOST_TURNS_REQUIRED=3`, `COMPOST_CURE_DAYS=60`, `COMPOST_FINISHED_SHARE=0.55`; turn has a 7-day minimum interval; Night cures. | `manure-storage.ts:102-104`; `#turnCompost` `:936-982`; `#advanceManureStorageNight` `:626-677`. | source-verified | Pass |
| Land return | `applyFinishedCompost` delegates to `soil-amendments.ts#applySoilAmendment` for the priced amendment record, then applies efficacy-scaled N/P/K to the field soil through `applyNutrients`. | `manure-storage.ts#applyFinishedCompost` `:985-1153` (`:1006`, `:1120-1130`); `soil-amendments.ts#applySoilAmendment` `:222-377`; `soil.ts#applyNutrients`. | source-verified | Pass |
| Settled / durable | Ledger posts freight/cost/revenue and amendment charge once; inventory lot zeroed on sale; windrow removed only after successful amendment; mass ledger reconciles feedstock. | `manure-storage.ts#pay` `:251-298`; `soil-amendments.ts:319-368`; `manure-invariants.ts#assertManureStorageMassConservation` `:365-374`. | source-verified | Pass |

## Complete trace

- **Public tool / exact schema.** `manage_manure` schema as stage 1; `haul`/`sell` require `[facilityId,kg]`, `pile` `[facilityId,feedstockKg]`, `turn` `[windrowId]`, `apply` `[windrowId,fieldId]`; `distanceKm`, `dry_run`, `verb` alternatives admitted. `sell_bulk_lot` requires `inventoryLotId` and whole `qty`. **source-verified.**
- **Registration / availability predicate.** Same `manage_manure` admission as stage 1; owner-hour gates apply to `pile`/`turn` (`MANURE_OWNER_HOURS`, `manureOwnerHourGate` `:76-98`) with `OWNER_HOURS_EXCEEDED` + `enablingTool:'end_day'`. **source-verified.**
- **Handler.** `haul/sell` resolves price from catalog product `manure` when `base_price.unit==='kg'`, else `MANURE_PROVISIONAL_CENTS_PER_KG = 1.2` (`:266-282`, price source echoed). `pile`/`turn` charge owner hours on success; `apply` passes `context?.seed` into `applyFinishedCompost` for field weather. **source-verified.**
- **Engine mutation.** `haulManure`: checks `kg <= facility.levelKg` (stored-mass authority, works after herd sale), `kg` whole ≥1, `distanceKm` finite ≥0, 24-haul year cap, `cash + revenue >= freight`; draws `min(kg, herdPool)` from pool then full `kg` from storage, posts `freightCostCents`/revenue, mints lot `saleSettled:true, valueCents:0, quantity:kg` with id from `uniqueNoticeId`. `buildCompostPile` derives `feedstockSpeciesId` from `dominantManureSpecies`, `finishedKg=floor(feedstock×0.55)`, `lostKg` the remainder, windrow id from cumulative feedstock + active suffix. `turnCompost` increments `turnCount`, books 1.5 h/turn, requires ≥7 days. **source-verified.**
- **Scheduler / Night caller.** Compost transition to `cured:true` only in `advanceManureStorageNight` (`:650-677`) via the finance composer (`finance-system.ts:186`); haul and apply are synchronous. **source-verified.**
- **Persisted state / invariants.** `manureStorage.hauls[]` (year-stamped), `windrows[]`, `massLedger`; invariant checks unique haul ids, per-year haul count ≤ `MAX_MANURE_HAULS` (imported constant), unique windrow ids, feedstock reconciliation (`invariants-extra.ts:1379-1404`; `manure-invariants.ts:365-374`). **source-verified.**
- **Observation / alert.** `manage_manure status` reports `hauls`, `haulsThisYear`, `haulLimitPerYear`, windrow `turnCount/temperatureC/cured`, `turnDue`; `manureAlerts` emits `manure:cured:*` and `manure:turn_due:*` with enabling tool `manage_manure` (`:1244-1267`). **source-verified.**
- **Ledger / NAV settlement.** Freight debits `storage`, credits `cash`; sale credits `other_income` with net cash effect; `soil-amendments.ts` debits `fertilizer` and credits `cash` (or inventory) once; cured windrow labour debits `labor`. No double credit at `sell_bulk_lot` (`:69-89`). **source-verified.**

## Verdict

**Pass.** Mass moves from facility to field; all money posts once; whole-kg quantities keep mass, inventory and settlement agreeable.

## Resolved since prior audit

No prior finding mapped here; the prior "Pass" row is consistent with current source. **historical** lead only.
