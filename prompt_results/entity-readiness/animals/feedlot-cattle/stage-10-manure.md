# Stage 10 — Byproducts and manure

## Evidence matrix

| Gate | Check | Evidence class | Source symbol | Result |
|---|---|---|---|---|
| Exposed | Catalog `daily_manure_kg_per_head = 20` for feedlot | source-verified | `catalog/data/animals/animals.json:60-79` | Pass |
| Exposed | Calibrated baseline `manureKgPerHeadPerDay = 20` | source-verified | `calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES.beef_feedlot` | Pass |
| Executed | Manure accrues each tick at `daily_manure/4 = 5` kg/head; `updateLivestock` adds to `herd.manureKg` | source-verified | `livestock-tick.ts:1665`; `livestock.ts#updateLivestock` | Pass |
| Executed | `herd.manureKg` bounds validated (finite, non-negative) by invariants | source-verified | `state/invariants-livestock.ts#assertLivestock` | Pass |
| Executed | `remove_manure` action empties accumulated herd manure; `manureHandlingEconomics` prices handling; `apply_manure` applies to fields | source-verified | `registry-livestock.ts#removeManureLivestock`; `grazing.ts#manureHandlingEconomics`; `tools/registry/manure.ts#applyManure` | Pass |
| Executed | `applyManure` respects setbacks (water/well/house) and winter bans for liquid CFO; nutrient caps | source-verified | `manure-application.ts#manureSetbackCheck`; `manureWinterSpreadRules`; `crop-zone-commit.ts#applyPenManureZoneSpread` | Pass |
| Executed | Confinement vs open lot facility affects MMP classification (600 AU vs 0 AU) in `manureManagementStatus` | source-verified | `manure-management.ts#manureFacilityCapacity`; `manureManagementStatus` | Pass |
| Executed | Feedlot profile is `beef_solid_feedlot` (short_ton), so the liquid-CFO winter ban does not apply | source-verified | `manure-application.ts#MANURE_PROFILE_BY_SPECIES`; `MANURE_PROFILES` | Pass |
| Effective | Manure distinct from bedding: bedding is drawn from inventory, manure accrues on `herd.manureKg` | source-verified | `livestock.ts` bedding draw; `livestock.ts#updateLivestock` | Pass |
| Effective | Facility change updates handling: facility bound on herd; `manureManagementStatus` re-reads state | source-verified | `buyLivestock`; `create_housing`; `manureManagementStatus` | Partial — facility does not change the manure *nutrient basis* (species-only) |
| Effective | A fixed-seed tick persists manure across the phase/year boundary | source-verified | `herd.manureKg` persists on `HerdState`; invariants tolerate | Pass |
| Observable | `get_manure_applications` and `get_mmp_status` expose records and facility classification | source-verified | `tools/registry/manure.ts`; `tools/registry/compliance.ts` | Pass |

## Trace

- Accrual: `updateLivestock(... update.manureKgPerHead = animal.daily_manure_kg_per_head
  / 4)` → `manureKg = (group.manureKg ?? 0) + head * 5`. Four ticks/day = 20
  kg/head/day.
- Handling/outlet: `manage_livestock action=remove_manure` calls
  `removeManureLivestock` → checks `manureProfileIdForSpecies('feedlot')` →
  computes `manureHandlingEconomics` → reduces `herd.manureKg`.
- Field application: `apply_manure` / `applyPenManureZoneSpread` →
  `penManureZoneSpread` (setback checks, winter ban) → `applyManureToZones`
  updates soil N/P/K via `MANURE_PROFILES.beef_solid_feedlot`.
- Compliance: `get_mmp_status` → `manureManagementStatus` → housing facility
  `is_cfo` contributes 600 AU; 60-head feedlot herd contributes 36 AU; the CFO
  barn therefore requires an MMP, the open lot does not.

## Note

Facility choice affects MMP/compliance (and only that); the nutrient handling
profile is keyed by species, so a confinement barn and open lot have the same
solid-manure nutrient profile. The prompt's "facility choice affects manure
handling and compliance" is therefore only half realised: compliance yes,
handling basis no.

## Verdict

**Fully functional** for accrual, persistence, removal, setback/nutrient
application and CFO classification; facility→handling coupling is partial.
