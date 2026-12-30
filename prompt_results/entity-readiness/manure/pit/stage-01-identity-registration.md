# Stage 1 — Identity and registration

## Scope

Verify `pit` is a first-class storage kind: `MANURE_STORAGE_KINDS.pit` (12,000¢ overflow fine), `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.pit` (1.2¢/kg), `MAX_MANURE_FACILITIES = 12`, and exposure through `manage_manure`, `get_mmp_status`, `get_waste_status` and scouting. Confirm `MANURE_PROFILE_BANDS` and `WASTE_DUTY_REGULATIONS` key application profiles and waste duties, not storage kinds.

## Evidence matrix

| Gate | Trace |
|---|---|
| Exposed | `manage_manure` registered once by `manureStorageToolEntries` at order 19.1, domain `field_work`, phase `M/A/E` (`source-verified`). Closed hand-written schema (`MANURE_ARG_SCHEMA`) admits `action`/`verb`, `facilityId`, `kind` enum `pit|lagoon|stockpile`, `capacityKg`, `kg`, `distanceKm`, `feedstockKg`, `windrowId`, `fieldId`, `dry_run` with action-scoped `allOf` requirements (`source-verified`). |
| Identity constants | `MANURE_STORAGE_KINDS.pit` label `Slurry pit`, `overflowFineCents: 12_000`; `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.pit = 1.2`; `MAX_MANURE_FACILITIES = 12`; `MAX_COMPOST_WINDROWS = 12`; `MAX_MANURE_HAULS = 24` (`source-verified`, `src/farmbench/engine/manure-storage.ts`). |
| Reachable | No `available` predicate blocks `manage_manure`; phase gate `M/A/E`; registration requires positive finite `capacityKg` and enough cash, max 12 facilities. Cost = `round(capacityKg × 1.2)` (`manureFacilityRegistrationCostCents`) (`source-verified`). |
| Executed | Handler `case 'register'` → `registerManureFacility` → `pay` posts `storage` debit / `cash` credit; duplicate id returns `ALREADY_CONTAINED`; cap returns `RECORD_CAP_EXCEEDED`; insufficient cash returns `INSUFFICIENT_FUNDS` (`source-verified`). |
| Persisted state | `extendedSystems.manureStorage.facilities[]` with `id`, `kind`, `capacityKg`, `levelKg: 0`, `conditionPct: 100`; `massLedger` initialised. Invariant `assertManureStorageState` checks unique ids, caps, kind enum, 1 ≤ capacity, 0 ≤ level ≤ capacity, 0 ≤ condition ≤ 100 (`source-verified`). |
| Observation | `manage_manure action:status` publishes facilities with fill, freeboard and `daysToFull`, plus `mmpCadence` and alerts (`source-verified`). `buildObservation.manureReadinessObservation` publishes `storageKinds` (including pit) and each facility (`source-verified`). `scout_field` publishes per-facility `fillFraction` and `daysToFull` (`source-verified`). `get_mmp_status` publishes `storageKinds` indirectly through `manureReadinessObservation` but its `facilities[]` omits registered storage facilities — see PIT-03. |
| Exported schema parity | Closed schema contains every camelCase handler key and all actions. Handler also accepts snake_case aliases `facility_id`, `windrow_id`, `field_id`; only `field_id` is in the global alias map, and none are in this tool's closed schema, so dispatch rejects them before the handler — see PIT-08. |
| Ledger / NAV | Registration debit posts once; `manureFacilityNavValueCents` carries `registrationCost × condition/100` inside the `structures` bucket; `manureFacilityNavCents` is an audit bucket (`source-verified`). |
| Evidence class | All source claims `source-verified`; no runtime probe. |

## Trace

- **Public tool/action:** `manage_manure action=register` (`src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries`).
- **Availability predicate:** `isToolAvailableInPhase` (`M/A/E`); no `available` attribute; tool is admitted by `providerVisibleTools` (`source-verified`).
- **Handler:** `register` branch of `manureStorageToolEntries` → `registerManureFacility`.
- **Engine mutation:** `pay` (`postLedgerEntry`) then `withStorage` writes the facility.
- **Night caller:** none for registration; the facility is consumed by `advanceManureStorageNight` (see stage 2).
- **Persisted state:** `FarmState.extendedSystems.manureStorage.facilities`.
- **Invariant:** `assertManureStorageState` via `assertStateInvariants`.
- **Observation:** `manage_manure action=status`; `manureReadinessObservation`; `scout_field`.
- **Ledger / NAV:** `storage` debit, `cash` credit in `pay`; `manureFacilityNavValueCents` in `structures`; `manureFacilityNavCents` audit bucket.
- **Exact source symbols:** `MANURE_STORAGE_KINDS`, `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY`, `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS`, `registerManureFacility`, `manureFacilityRegistrationCostCents`, `manureFacilityNavValueCents`, `assertManureStorageState`.
- **Evidence class:** `source-verified`.

## Profile and duty key separation

- `MANURE_PROFILE_BANDS` keys: `swine_liquid_pit`, `beef_solid_feedlot`, `dairy_liquid_slurry`, `poultry_dry_litter` (`source-verified`).
- `WASTE_DUTY_REGULATIONS` keys: 11 `WasteDutyKind` values including `manure_storage`, not `pit`/`lagoon`/`stockpile` (`source-verified`).
- `MANURE_STORAGE_KINDS` keys: `pit`, `lagoon`, `stockpile` only (`source-verified`).

## Findings touching this stage

- **PIT-03 (Medium):** `get_mmp_status.facilities` omits registered storage facilities even though their capacity enters `animalUnitCapacity` through `manureStorageAnimalUnits`.
- **PIT-08 (Low):** `manage_manure` schema/handler alias drift.
- **PIT-09 (Low):** facility `conditionPct` decays but has no repair path and no capacity effect.

## Verdict

**Partially functional** — identity, pricing and registration are live and reachable; the MMP status readout hides the registered pit's facility row.
