# Stage 4 - Return flow (manure → soil nutrients)

**Audit header:** seed `1` (designated) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · persona: beef cow-calf + alfalfa/cover forage · source-only, runtime **not re-probed**.

## The seam being traced

Herd manure accrues into one herd pool. Field application, storage haul and compost draw from that
pool (and from the physical storage mirror when one exists). Applied nutrients enter the ordinary
soil pools through `applyNutrients`. The criteria are: real state mutation, inventory identity, and
**no duplicate nutrient or product credit**.

## Evidence matrix

| Step | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Apply manure | `apply_manure` (`field_id`, `herd_id`, `manure_kg`, optional `acres`, `application_method`, `hours_to_incorporation`) | one entry, phase `M/A/E`, no domain gate | `applyManure` | `calculateManureNutrients` → `scaleNutrientsByEfficacy` → `applyNutrients(field.soil, ...)`; `withOrganicMatter`; pool and storage drawn synchronously | no scheduler order; Night `advanceManureStorageNight` skips `storageDrawn` records | `DrawnApplicationRecord` in `compliance.manureApplicationRecords`; `assertManureApplicationRecords` requires `applied = yearOne − volatilized`, per-acre × acres = total within 1e-8; `assertManureStorageMassConservation` reconciles facility mass | warnings for winter/frozen/rain/setback/incorporation; violations for inspection lottery; `applicationRules` projection | no cash (on-farm manure); soil nutrient gain is NAV-relevant | `src/farmbench/tools/registry/manure.ts#applyManure` | source-verified |
| Nutrient conversion | engine helper | - | - | kg → profile quantity (short ton or 1,000 gal) → N/P/K lb → kg/ha × (acres/fieldAcres) | - | - | - | - | `src/farmbench/engine/manure-application.ts#calculateManureNutrients` | source-verified |
| Soil write | engine helper | - | - | `applyNutrients` delegates to `applyNutrientFlux`, the single nutrient writer | - | non-negative soil pools checked by the invariant hub | - | - | `src/farmbench/engine/soil.ts#applyNutrients` | source-verified |
| Storage Night | automatic | - | `advanceManureStorageNight` | fill from herd-pool delta; drawdown of non-synchronous applications; compost cure labour | `systems.ts` → finance/lifecycle Night pass | facilities, windrows, mass ledger, overflow marks, `manureStorageLastHerdKg` | `MANURE_OVERFLOW`; `manureAlerts` | overflow fine (`fines`/cash); compost cure labour | `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` | source-verified |
| Haul / sell | `manage_manure action=haul|sell` (`facilityId`, `kg`, `distanceKm`) | one entry, hand-written closed schema | `manureStorageToolEntries` → `haulManure` | draws pool + facility; `sell` mints a zero-book `saleSettled` lot and pays revenue | none | `ManureHaulRecord`; max hauls/year; `assertManureStorageMassConservation` | `MANURE_OVERFLOW` alerts | freight debit, revenue credit | `src/farmbench/engine/manure-storage.ts#haulManure` | source-verified |
| Bulk-lot retire | `sell_bulk_lot` (`inventoryLotId`, `qty`) | one entry, `markets` | `sellBulkLot` | a `saleSettled` lot is zeroed with **zero** revenue; a normal lot pays catalog price | none | inventory | - | cash/other_income for normal lots only | `src/farmbench/tools/registry/manure.ts#sellBulkLot` | source-verified |
| Compost pile / turn | `manage_manure action=pile|turn` | same entry | `buildCompostPile`, `turnCompost` | windrow feedstock from pool+storage; owner hours; cure at Night | `advanceManureStorageNight` | windrows capped, cured after turns + cure days; `assertManureStorageMassConservation` | turn-due alerts | labour/cash | `src/farmbench/engine/manure-storage.ts#buildCompostPile`, `#turnCompost` | source-verified |
| Apply compost | `manage_manure action=apply` (`windrowId`, `fieldId`) | same entry | `applyFinishedCompost` | (a) `applySoilAmendment(...'compost')` writes an `AmendmentRecord` with `nitrogenCreditKgHa: 18` and charges 4,200 c/ac; (b) `calculateManureNutrients(finishedKg)` adds first-year manure N/P/K to soil | Night compost cure in `advanceManureStorageNight`; amendment N credited per tick in agronomy | amendment record + manure application record? (only the amendment record is written here) | amendment expiry alerts | fertilizer/cash charge; slow N credit over 365 days | `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` | source-verified |
| Amendment N | engine helper | - | - | `amendmentNitrogenCreditPerTick` adds `18 / (365×4)` kg/ha N every tick for a compost record | agronomy system (`agronomy.ts` 1419-1430) | amendment persistence window | `get_amendment_status` | soil N gain | `src/farmbench/engine/crop-nutrients.ts#amendmentNitrogenCreditPerTick` | source-verified |
| Cover graze return | `graze_cover_crop` | see stage 3 | `grazeCoverCrop` | soil N `+= manureKgHa × 0.02`; herd manure `+= manureKgHa × areaHa` | direct | `CoverGrazingRecord`; grazing history invariant | `get_intercrop_status` | labour cash only | `src/farmbench/engine/intercropping.ts#grazeCoverCrop` | source-verified |

## Findings

### F-01 (High) - cover-graze manure is scaled by field area twice

`grazeCoverCrop` computes `manureKgHa = MANURE_KG_PER_HEAD_DAY * head * days * fraction`
(a **total** kg value, despite the name) and then both:

- writes `herd.manureKg += manureKgHa * areaHa`, and
- applies `nitrogenKgHa: manureKgHa * 0.02` to a **per-hectare** soil field.

For one beef cow-day on the canonical 40-acre field (16.19 ha) the herd receives
`12 × 16.19 ≈ 194 kg` of manure instead of 12 kg, and the soil receives 0.24 kg N/ha instead of
`12 × 0.02 / 16.19 ≈ 0.0148 kg N/ha`. The excess manure is later spread through `apply_manure` for
free N/P/K. A one-hectare field is correct, which is the tell: the credit depends on field size.

### F-02 (Medium) - compost N is credited twice and independently of mass

A cured windrow applied through `manage_manure action=apply`:

1. books an `AmendmentRecord` for `compost`, whose published `nitrogenCreditKgHa` is 18 kg/ha,
   amortised every tick for 365 days by `amendmentNitrogenCreditPerTick`; and
2. adds first-year available manure N for the same `finishedKg` through `calculateManureNutrients`.

The same physical N is therefore counted on two schedules. The amendment credit also ignores the
applied mass and the field size - a 5 kg windrow on 100 acres books the same 18 kg/ha as a 50-tonne
application - because the amendment record carries no quantity. Additionally the application
charges the **commercial** compost price (4,200 c/ac) for farm-made compost.

## Cleared checks

- Herd pool and storage are two views of one mass: `apply_manure` debits both by the same kg and
  reduces `manureStorageLastHerdKg`, so the Night fill (`herdKg − lastHerdKg`) does not re-credit
  what was applied. No double draw found.
- A settled haul lot (`saleSettled: true`) is retired by `sell_bulk_lot` with zero revenue; a retry
  returns `ALREADY_SETTLED`. No double cash.
- Application record units are invariant-checked (`applied = yearOne − volatilized`).

## Gate assessment

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass (source) | `apply_manure`, `manage_manure`, `sell_bulk_lot` each registered once. |
| Reachable | Pass (source) | Manure tools carry no domain gate; cattle manure accrues daily. |
| Executed | Not verified | No run. |
| Effective | **Fail (source)** for F-01/F-02; pass for direct manure application | Nutrient mass reaches soil, but compost and cover-graze credits are duplicated/over-scaled. |
| Observable / recoverable | Pass (source) | Alerts name enabling tools; violations are recorded rather than silently dropped. |
| Settled / durable | Partial | Soil writes persist and mass invariants hold, but the compost path writes no manure application record for the manure-path nutrients, so the two credits cannot be reconciled from one ledger. |
| Repeatable / economical | Not verified | No run. |
