# Stage 1 — Identity and registration (`stockpile`)

## Scope

The entity is **`stockpile` (Solid stockpile, `MANURE_STORAGE_KINDS.stockpile`)**. Verify its published identity, 8,000 ¢ overflow fine and 0.4 ¢/kg capacity cost, the 12-facility cap, and that `manage_manure`, `get_mmp_status`, `get_waste_status`, `get_field_status` and the observation expose it from persisted state.

## Trace

| Item | Evidence (current source) | Class |
|---|---|---|
| Public tool | `manage_manure`, one registration at `src/farmbench/tools/registry/manure-storage.ts:123-125` (`manureStorageToolEntries`, order `19.1`) | source-verified |
| Phase / domain | `phase: 'M/A/E'`, `domain: 'field_work'`, `action: 'manage_manure'`, not a placeholder | source-verified |
| Availability predicate | none (`available`/`prerequisite` absent in `TOOL_REGISTRY`), so all `M/A/E` phases see it; `availableToolsForState` only filters `hire_contractor` and `LIVESTOCK_ONLY_TOOLS`, neither applies | source-verified |
| Provider schema | hand-written closed `inputSchema` from `MANURE_ARG_SCHEMA` (`manure-storage.ts:35-48`) plus `allOf` conditional-required clauses for `register`, `haul`, `sell`, `pile`, `turn`, `apply`, `dispose`; `additionalProperties: false`; `dry_run` admitted because `field_work` is in `DRY_RUN_DOMAINS` | source-verified |
| Handler | `manage_manure` switch in `src/farmbench/tools/registry/manure-storage.ts:158-404`; `register` at `:186`, `status` at `:211` | source-verified |
| Engine mutation | `registerManureFacility` (`src/farmbench/engine/manure-storage.ts:341`) appends `{id, kind, capacityKg, levelKg: 0, conditionPct: 100}` to `extendedSystems.manureStorage.facilities`; `massLedger` initialised via `emptyMassLedger()` | source-verified |
| Rejections | unknown kind / non-finite or `<1` capacity / empty id → `VALIDATION_ERROR`; duplicate id → `ALREADY_CONTAINED`; 12th+ facility → `RECORD_CAP_EXCEEDED`; cash < cost → `INSUFFICIENT_FUNDS` (all state-preserving) | source-verified |
| Pricing | `MANURE_STORAGE_KINDS.stockpile.overflowFineCents = 8_000` (`manure-storage.ts:87-91`); `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.stockpile = 0.4` (`:316-320`); `manureFacilityRegistrationCostCents` rounds `capacityKg × 0.4` | source-verified |
| Caps | `MAX_MANURE_FACILITIES = 12` (`:109`), `MAX_COMPOST_WINDROWS = 12` (`:110`), `MAX_MANURE_HAULS = 24` (`:111`) | source-verified |
| Duty / profile tables | `WASTE_DUTY_REGULATIONS.manure_storage` (`src/farmbench/engine/waste-system.ts:857-862`) records the freeboard requirement and `DUTY_COST_CENTS.manure_storage = 8_000` (`waste-system.ts:107-120`). `MANURE_PROFILE_BANDS` (`manure-application.ts:38-66`) has **no** `stockpile` key: profiles are species-level, and solid stockpiled beef manure maps to `beef_solid_feedlot` via `manureProfileIdForSpecies` (`:525-531`). This is the prompt's "distinct facility/species/duty tables" caveat (M-06). | source-verified |
| Status read | `manage_manure action=status` (`registry/manure-storage.ts:211-260`) returns `dailyGenerationKg` (`generationEstimator: 'calibrated_per_head'`), `nightFillKg` (`nightFillEstimator: 'herd_pool_delta'`), facility `fillFraction`/`freeboardKg`/`daysToFull`, windrow cure state, haul counts and `mmpCadence` | source-verified |
| Other reads | `get_mmp_status` (`src/farmbench/tools/registry/compliance.ts:788`, phase `*`), `get_waste_status` (`src/farmbench/tools/registry/operations.ts:79`, phase `*`); `get_field_status` publishes `manureStorage` rows plus `manureStorageEnablingTool: 'manage_manure'` (`registry/field-work.ts:1012-1024`) | source-verified |
| Observation | `buildObservation().manureReadiness.storageKinds` lists all three kinds with `overflowFineCents`; `manureReadiness.storage[]` carries `capacityKg`, `levelKg`, `fillPct`, `freeboardKg`, `daysToFull`, `overflowFineCents`, `conditionPct` (`observe.ts:5337-5415`, wired at `:5524,6033`) | source-verified |
| Persistence / invariants | `assertManureStorageState` (`invariants-extra.ts:1500`) enforces caps, unique ids, known kinds, `0 ≤ levelKg ≤ capacityKg`, `0 ≤ conditionPct ≤ 100`; `assertManureStorageMassConservation` (`manure-invariants.ts:322`) checks level = filled − applied − hauled − windrowFeed − clampLoss within 1 kg | source-verified |
| Ledger / NAV | registration posts `storage` debit + `cash` credit through `pay` (`manure-storage.ts:263-306`); `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:54`) prices `cost × condition/100` into `computeDetailedNav` (`scoring.ts:882`) | source-verified |

## Gaps found in this stage

- **STK-05 (Medium):** `manureManagementStatus` adds `manureStorageAnimalUnits(state)` to `animalUnitCapacity` (`manure-management.ts:239-244`) but builds `facilities` only from catalog `manureFacilities` and `housings`. `get_mmp_status` therefore returns an empty `facilities` list for a registered stockpile and `apply_manure` reports `facilityRead: 'not_exposed_barn_card_only'`.
- **STK-12 (Low):** the closed schema reads `facilityId`, `windrowId`, `capacityKg`, `feedstockKg`, `distanceKm` but only `field_id` is in `TOOL_ARG_ALIASES`; snake_case requests fail boundary validation.
- **STK-18 (Low):** a 1 kg stockpile rounds `1 × 0.4` to `0` cents — free registration (NAV 0, so no capital mint). The label is `Solid stockpile`, not the prompt's "Manure stockpile"; `manage_manure` and `activate_pollution_rider` share order `19.1`.
- **Prompt claim not met:** `scout_field` does not read or expose stockpile state; the exposure is via `get_field_status` and the observation.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | one provider-visible `manage_manure`, phase `M/A/E`, closed schema admitting every handler action |
| Reachable | Pass | no domain/prerequisite gate; M/A/E phases; cash-only cost |
| Executed | Pass | handler → `registerManureFacility` → persisted facility + `massLedger` |
| Effective | Pass | capacity, overflow fine, AU and NAV are consumed by later stages |
| Observable / recoverable | Partial | status + observation + `get_field_status` expose it; `get_mmp_status.facilities` omits it (STK-05) |
| Settled / durable | Pass | ledger posting once; NAV carries it; invariant validates shape |
| Repeatable / economical | Partial | 12-facility cap and cheap per-kg cost; 1 kg free edge (STK-18) |

## Verdict

**Partially functional** (source-only) — identity and registration are fully wired and exactly one registration exists; the `get_mmp_status` facility-list omission and small schema/ordering drifts are the open items.
