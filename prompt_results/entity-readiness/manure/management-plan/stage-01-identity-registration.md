# Stage 1 — Identity and registration

**Verdict: Partially functional (source-verified).**

The MMP is a real, priced compliance entity, but the prompt's stated storage table placement does not exist and the required initial filing has no deadline (MMP-01).

## What the entity is

| Property | Value | Source | Evidence |
|---|---|---|---|
| Compliance code emitted | `mmp_required` / `safo_exempt` | `manureManagementStatus.classification` (`src/farmbench/engine/manure-management.ts:204`) | `source-verified` |
| Applicability threshold | `MMP_ANIMAL_UNIT_THRESHOLD = 500`; strict `>` (`mmpApplicable`) | `manure-management.ts:17,144` | `source-verified` |
| Initial filing fee | `MMP_INITIAL_FILING_FEE_CENTS = 25_000` | `manure-management.ts:19` | `source-verified` |
| Annual fee rate | `MMP_ANNUAL_FEE_CENTS_PER_AU = 15` | `manure-management.ts:21` | `source-verified` |
| Annual fee floor / cap | `1_500` / `50_000` | `manure-management.ts:23,25` | `source-verified` |
| Record retention | `MMP_RECORD_RETENTION_YEARS = 5` | `manure-management.ts:28` | `source-verified` |
| Construction permit | 25,000¢ at `>= 1_000` AU | `MMP_CALIBRATED_FRAMEWORK` (`manure-management.ts:63`), `mmpConstructionPermitFeeCents` (`:375`) | `source-verified` |
| Synthetic-N enforcement | `'disabled'` | `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT` (`:79`), `mmpCadenceStatus` | `source-verified` |
| Storage record cap | `MAX_MANURE_FACILITIES = 12` | `manure-storage.ts:109` | `source-verified` |
| Storage facility kinds | `pit` / `lagoon` / `stockpile` | `MANURE_STORAGE_KINDS` (`manure-storage.ts:87`) | `source-verified` |
| Storage AU conversion | `1 / 25 = 0.04 AU/kg` | `MANURE_STORAGE_AU_PER_KG_CAPACITY` (`manure-management.ts:35`) | `source-verified` |
| Rows in `WASTE_DUTY_REGULATIONS` | 11 duties, including `manure_storage` (8,000¢) referencing `nutrient_management_plan` | `waste-system.ts:814` | `source-verified` |
| Rows in `MANURE_PROFILE_BANDS` | four nutrient profiles (swine/beef/dairy/poultry) | `manure-application.ts:38` | `source-verified` |

**Prompt-premise finding (MMP-12):** `MANURE_STORAGE_KINDS`, `WASTE_DUTY_REGULATIONS` and `MANURE_PROFILE_BANDS` do **not** load a `manure management plan` record with 25,000¢ / 15¢/AU. The MMP authority is `src/farmbench/engine/manure-management.ts`; the storage kinds are physical stores, the waste-duty table holds an unrelated `manure_storage` freeboard duty, and the profile bands are nutrient conversions. This is documentation/prompt drift, not a missing implementation.

## Registration / reachability trace

| Layer | Exact symbol | Behaviour | Evidence |
|---|---|---|---|
| Public tool (compliance read) | `get_mmp_status` (`src/farmbench/tools/registry/compliance.ts:788`) | phase `*`, domain `compliance`, no prerequisites, no `available` gate; read-only `manureManagementStatus` | `source-verified` |
| Public tool (file) | `file_report` (`compliance.ts:483`) | phase `M/A/E`, domain `compliance`; `report_type` `mmp` / `manure_management_plan` / `mmp_initial` / `mmp_annual_update` | `source-verified` |
| Public tool (manifest) | `manage_manure` (`src/farmbench/tools/registry/manure-storage.ts:125`) | phase `M/A/E`, domain `field_work`, no prerequisites; JSON-Schema-validated actions register/status/haul/sell/pile/turn/apply/dispose | `source-verified` |
| Public tool (waste read) | `get_waste_status` (`src/farmbench/tools/registry/operations.ts:79`) | phase `*`, domain `operations`; derives due day from persisted pickup or interval | `source-verified` |
| Public tool (application history) | `get_manure_applications` (`src/farmbench/tools/registry/observe.ts:1217`) | phase `*`, domain `observe`; returns retained application records | `source-verified` |
| Dispatcher boundary | `invokeToolCore` → `validateToolArgs` (`src/farmbench/runner/dispatcher.ts:1124,1402`) | closed schema + alias expansion + invariant check | `source-verified` |
| Availability filter | `availableToolsForState` (`src/farmbench/tools/registry.ts:1092`) | none of the above is filtered by phase domain or state; `manure` domain is not a prerequisite anywhere | `source-verified` |
| Provider visibility | `providerVisibleTools` / `exportToolSchemas` (`registry.ts`) | `placeholder` is false for all five, so they are provider-visible | `source-verified` |
| Registration predicate | `registerManureFacility` (`manure-storage.ts:341`) | kind ∈ `MANURE_STORAGE_KINDS`, finite `capacityKg >= 1`, non-empty id, unique id (`ALREADY_CONTAINED`), `<= 12` (`RECORD_CAP_EXCEEDED`), cash ≥ cost (`INSUFFICIENT_FUNDS`) | `source-verified` |
| Cost | `manureFacilityRegistrationCostCents` (`manure-storage.ts:325`) | `round(capacityKg × {pit: 1.2, lagoon: 0.8, stockpile: 0.4})` | `source-verified` |
| Ledger post | internal `pay` (`manure-storage.ts:266`) | debit `storage`, credit `cash` once via `postLedgerEntry` (`ledger.ts`) | `source-verified` |
| Observation | `manureReadinessObservation` (`src/farmbench/engine/observe.ts:5337`, spread at `:6033`) | publishes `mmp.planFiled`, cadence, storage list, storage kinds and enabling tools; absent unless plan/seam/records exist | `source-verified` |

## Effective-AU arithmetic

- Opening standard state: catalog facility `facility_swine_finisher_small` = `1000 × 0.4 = 400 AU` + `facility_apiary_yard` (not CFO) = 0 AU; herd 60 layers = 0.6 AU; storage seam absent → `animalUnitCapacity = 400`, `effectiveAnimalUnits = 400` → **`safo_exempt`**.
- Registering a 3,000 kg pit adds `3,000 × 0.04 = 120 AU` → `520 AU` → **`mmp_required`**, registration cost `3,600¢`.
- Registering 12,500 kg (500 AU exactly) is still `safo_exempt` because `mmpApplicable` is strictly `>`; 12,501 kg crosses.
- A herd-only route needs `> 500 / 0.01 = 50,001` layers or `> 500 / 1 = 501` beef cow-calf head.

## Findings

- **MMP-01 (High):** required initial filing has no deadline and no penalty. `sweepMmpDeadlines` returns immediately when `plan.initialFiledAt === undefined`; `manureManagementStatus` only reports `initialFilingStatus: 'required_not_filed'`, and no `complianceRequirements` row is created for an unfiled plan.
- **MMP-06 (Medium):** `manureManagementStatus.facilities` is built from catalog facilities and housings only; a registered storage facility that raises `animalUnitCapacity` is invisible in `facilities`, which also makes `applicationRules.planRequired.facilityRead` report `not_exposed_barn_card_only`.
- **MMP-12 (Low):** prompt/table premise drift described above.
- **MMP-13 (Low):** `activeDomains` adds `'manure'` only after `manureManagementPlan.initialFiledAt` exists, but no tool uses `prerequisite: 'manure'` or `hasDomain(state, 'manure')`; the domain flag is inert.
