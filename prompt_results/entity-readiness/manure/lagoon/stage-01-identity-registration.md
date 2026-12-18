# Stage 1 — Identity and registration (`lagoon`)

**Verdict: Pass.** **Evidence class: source-verified** (no runtime probe).

The entity is `lagoon` in `MANURE_STORAGE_KINDS`; its overflow fine is 18,000¢, its capacity price is 0.8¢/kg, and `MAX_MANURE_FACILITIES = 12` bounds the record set. It is exposed by `manage_manure`, `get_mmp_status`, `get_waste_status` and `scout_field`/`buildObservation`.

## Evidence matrix

| Gate | Status | Exact evidence |
|---|---|---|
| Exposed — exactly one registry entry | Pass | `manage_manure` defined once at `src/farmbench/tools/registry/manure-storage.ts:124`; duplicate names throw at `tools/registry.ts:908-917`. No `placeholder: true` on any tool (`tools/registry.ts:1135-1140`). |
| Exposed — correct phase/domain | Pass | `domain: 'field_work'`, `phase: 'M/A/E'`, `order: 19.1` (`manure-storage.ts:121-129`). `apply_manure` is `field_work`, phase `'*'` (`tools/registry/manure.ts:841-844`). |
| Exposed — schema admits every action/alias | Pass | `MANURE_ARG_SCHEMA` (`manure-storage.ts:36-48`) declares `action`, `verb`, `facilityId`/`facility_id`, `kind` enum `['pit','lagoon','stockpile']`, `capacityKg`, `kg`, `distanceKm`, `feedstockKg`, `windrowId`/`windrow_id`, `fieldId`/`field_id`, `dry_run`; `allOf` required clauses for `register`/`haul`/`sell`/`pile`/`turn`/`apply` (`:134-175`). Provider schema canonicalized at `tools/registry.ts:435-465,468-488`; dispatch aliases expanded at `:415-432`. |
| Reachable — availability predicate | Pass | `manage_manure` has no `available`/`prerequisite` gate; `availableToolsForState` (`tools/registry.ts:1054-1088`) admits it in M/A/E. Registration needs no pre-existing facility; it needs positive capacity, cash ≥ price, and `< 12` facilities. |
| Executed — handler → engine | Pass | `manure-storage.ts:185-209` validates kind and calls `registerManureFacility`; engine at `manure-storage.ts:343-391`. |
| Effective — price & identity | Pass | `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.lagoon = 0.8` (`:318-324`); `manureFacilityRegistrationCostCents` (`:327-340`) = `round(capacityKg × 0.8)`. |
| Observable | Pass | See trace below. |
| Settled/durable | Pass | See trace below. |

## Complete trace

- **Public tool/action and schema.** `manage_manure` with `action: 'register'`, `kind: 'lagoon'`, `facilityId: <string>`, `capacityKg: <number ≥ 1>` (or camel/verb aliases). `MANURE_ARG_SCHEMA` above; provider schema is hand-written and closed (`additionalProperties: false`) at `manure-storage.ts:130-176`.
- **Registration & availability predicate.** `TOOL_REGISTRY` assembled by spreading ordered domain arrays and stable sorting (`tools/registry.ts:844-905`); uniqueness asserted at `:908-917`; `providerVisibleTools()` filters by `isAgentAdmitted` (`:962-970`); schema export from the same set (`:1157-1179`); phase filter `isToolAvailableInPhase` applied in `availableToolsForState` (`:1062`). No alias/shadow `manage_manure` registration exists.
- **Handler.** `manure-storage.ts:185-209`: invalid kind → `VALIDATION_ERROR`; then `registerManureFacility`.
- **Engine mutation.** `registerManureFacility` (`manure-storage.ts:343-391`): validates `Object.hasOwn(MANURE_STORAGE_KINDS, kind)`, `capacityKg ≥ 1`, non-empty `facilityId`, duplicate id → `ALREADY_CONTAINED`, `facilities.length ≥ MAX_MANURE_FACILITIES` → `RECORD_CAP_EXCEEDED`, insufficient cash → `INSUFFICIENT_FUNDS`. `pay()` (`:251-298`) posts a `storage` debit / `cash` credit and recomputes cash from the ledger. Adds `{id, kind, capacityKg, levelKg:0, conditionPct:100}`.
- **Scheduler / Night caller.** Registration is synchronous; no scheduler order is created. Persistence is via `extendedSystems.manureStorage`.
- **Persisted state & invariants.** `ManureStorageState.facilities` (`manure-storage.ts:174-186`). `assertManureStorageState` (`state/invariants-extra.ts:1376-1419`) enforces unique facility ids and the imported `MAX_MANURE_FACILITIES`; `assertManureStorageMassConservation` (`state/manure-invariants.ts:322-375`) enforces finite capacity/level/condition and imported caps. Both are called by `assertStateInvariants` (`state/invariants.ts:200-201`) from `runTick` (`tick.ts:116-118`).
- **Observation/alert.** `manage_manure action:status` publishes `kind`, `capacityKg`, `levelKg`, `fillFraction`, `freeboardKg`, `daysToFull`, `mmpCadence` (`manure-storage.ts:210-260`). `buildObservation.manureReadinessObservation` publishes `storageKinds` (kind, label, `overflowFineCents` = 18,000 for lagoon) and per-facility `storage` rows (`observe.ts:3662-3700,3847-3901`). `scout_field` publishes `manureStorage` rows with `fillFraction` and `daysToFull` plus `manureStorageEnablingTool: 'manage_manure'` (`tools/registry/field-work.ts:973-985`). `get_mmp_status` delegates to `manureManagementStatus` (`tools/registry/compliance.ts:777-798`), whose `animalUnitCapacity` includes `manureStorageAnimalUnits` (`manure-management.ts:238-240`). `get_waste_status` (`tools/registry/operations.ts:74-99`) uses the state-derived collection authority; `WASTE_DUTY_REGULATIONS.manure_storage` keys the duty (`waste-system.ts:850-853`). Note: `MANURE_PROFILE_BANDS` keys profiles and `WASTE_DUTY_REGULATIONS` keys duties, **not** storage kinds — the lagoon identity authority is `MANURE_STORAGE_KINDS`.
- **Ledger/NAV settlement.** Registration posts one balanced ledger entry; NAV prices the facility once in the `structures` bucket via `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:46-58`, consumed at `scoring.ts:789-796`).
- **Exact source symbols.** `MANURE_STORAGE_KINDS`, `ManureStorageKind`, `MAX_MANURE_FACILITIES`, `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY`, `manureFacilityRegistrationCostCents`, `registerManureFacility`, `manureStorageToolEntries`.

## Note

The prompt's expected exposure via "scouting" is present in current source (`scout_field`); see Stage 7 and the "Resolved since prior audit" subsection of `findings-and-fixes.md`.
