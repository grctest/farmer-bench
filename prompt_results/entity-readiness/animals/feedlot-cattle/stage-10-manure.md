# Stage 10 - Byproducts and manure

**Verdict: partial.** Manure accrues at the catalog rate from the live tick, moves through a real storage/applications/compost loop, and facility-backed housing drives MMP compliance. The facility a buyer binds at purchase is dead, the handling wage is swine-only, and pen condition does not follow bedding/manure reality.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `apply_manure` order 19, every phase (`src/farmbench/tools/registry/manure.ts`, per `lat.md/tool-plumbing.md:77`); `manage_manure` storage actions (`src/farmbench/tools/registry/manure-storage.ts:129`); `sell_bulk_lot` 19.2; `manage_housing` facility binding (`housing.ts:1089-1100`). | source-verified | pass |
| Reachable | `apply_manure` needs a herd with `manureKg` and a field; storage needs a registered facility (`registerManureFacility`, `manure-storage.ts:343-392`). | source-verified | pass |
| Executed | The tick calls `updateLivestock` with `manureKgPerHead = catalog daily manure / 4` (`src/farmbench/engine/livestock-tick.ts:1650`), so 60 head accrue 20 kg/head/day = 1,200 kg/day across four phases (`src/farmbench/engine/livestock.ts:318-340`). `advanceManureStorageNight` fills storage from the herd pool, draws down applications, fines overflow and cures compost (`manure-storage.ts:528-701`). `apply_manure` checks storage freeboard, winter/frozen/rain/setback/incorporation rules, prices nutrient efficacy, records the application and debits the pool synchronously (`manure.ts:418-711`). | source-verified | pass |
| Effective | Winter rule, frozen ground, heavy rain, unknown setbacks, setback breach, late incorporation and unsafe storage each cut efficacy and record a runoff violation (`manure.ts:448-644`). Applied N/P/K reach the field soil through `scaleNutrientsByEfficacy` (`manure.ts:648-680`). MMP status reads CFO housing facilities and storage AU (`manure-management.ts:204-325`). | source-verified | pass |
| Observable and recoverable | Warnings list the exact reason (`winter_rule:...`, `frozen_ground:...`, `setback_unknown:...`), overflow raises `MANURE_OVERFLOW` and a fine, `manureAlerts` publishes storage pressure, and the mass ledger reconciles the pool (`manure-storage.ts:447-470, 1169`). | source-verified | pass |
| Settled and durable | Manure lives on `herd.manureKg` (validated finite/non-negative at `invariants-livestock.ts:536-545`) and storage levels persist across ticks and phase boundaries; compost and hauls settle through the ledger. | source-verified | pass |
| Repeatable and economical | Manure is worth 2c/kg at the catalog anchor (`products/livestock.json:194-208`), i.e. 40c/head/day of nutrient value before application costs; storage registration and hauling are paid. | source-verified (arithmetic) | pass |

## Trace

- **Public tool/action:** `apply_manure` (`herdId`, `fieldId`, `manureKg`, `applicationMethod`, `acres`, ...), `manage_manure` (`register`, `status`, `haul`, `sell`, `pile`, `turn`, `apply`), `sell_bulk_lot`.
- **Registration/availability:** manure tool group orders 19-19.2; manure-storage entries in its own group.
- **Handler:** `src/farmbench/tools/registry/manure.ts#applyManure`; `manure-storage.ts#registerManureFacility`, `#haulManure`, `#buildCompostPile`, `#turnCompost`.
- **Engine mutation:** `herd.manureKg`, `extendedSystems.manureStorage.facilities[].levelKg`, `windrows`, `massLedger`, `compliance.manureApplicationRecords`, field soil nutrients.
- **Scheduler/Night caller:** `advanceManureStorageNight` (Night), `automation-effects.ts#autoScraping` for a scraper asset.
- **Persisted state/invariants:** manure storage state validated by `assertManureStorage` (`src/farmbench/engine/state/manure-invariants.ts`) and `assertInventorySeams`.
- **Observation/alert:** `manureAlerts`, MMP status, windrow rows.
- **Ledger/NAV settlement:** application/registration/haul/compost postings; `manureFacilityNavValueCents` enters NAV (`src/farmbench/engine/scoring.ts:789, 995`).

## Gaps found

1. **Purchase facility is write-only (FB-F3).** `buyLivestock` stamps `herd.facilityId`, but no code reads it; MMP reads `housing.facilityId` (`manure-management.ts:214-222`). A pen bought with the CFO barn id gets none of the CFO classification.
2. **Facility capacity check unreachable.** The species cap of 60 is checked before a 600/1,000-head facility, so the design-capacity branch can never bind for feedlot (`registry-livestock-sales.ts:1884-1897` then `2055-2070`).
3. **Handling wage swine-only (FB-F10).** The Night pass posts `MANURE_HANDLING_CENTS_PER_HEAD_DAY` labour only when `herd.speciesId === 'swine'` (`livestock-tick.ts:1689-1714`), despite the comment at 1651-1653 saying the published per-head wage is posted for the accrual.
4. **Bedding is not manure.** Bedding is a separate `straw-bedding` inventory draw (`livestock.ts:434-518`); manure is the herd pool. They are distinct, which is correct - but bedding condition feeds welfare and pen condition while manure does not, so a dirty pen is not modelled as a manure-handling problem.
5. **Pen condition opt-in (FB-F6).** Manure/bedding state does not drive `penConditionGainFactor`; only the predation seam's bedding drift does.

## Findings

- FB-F3, FB-F6, FB-F10.
