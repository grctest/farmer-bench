# Stage 1 — Identity and registration

_Evidence as of 2026-12-29. Seed `compost-windrow-audit-2026`, ruleset `standard`, standard opening (60 layers, Home Place 40 ac), horizon 365 days. Source-only; no runtime probe._

## Verdict

**Partially functional.** `manage_manure` is a single, provider-visible, schema-closed entry that can register a storage facility and build/turn/apply a windrow, and the three caps are enforced. But `compost windrow` is **not** a `MANURE_STORAGE_KINDS` value, a `WASTE_DUTY_REGULATIONS` duty or a `MANURE_PROFILE_BANDS` profile; the entity is a separate `manureStorage.windrows` collection fed by a registered pit/lagoon/stockpile. `get_mmp_status`, `get_waste_status` and `scout_field` do not expose windrows from state.

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| Exactly one registry entry for `manage_manure` | Pass | `src/farmbench/tools/registry/manure-storage.ts:125`; no duplicate name (`rg` over `tools/`); `TOOL_BY_NAME` would throw on duplicate (`tools/registry.ts`) — source-verified |
| Correct phase and domain | Pass | `phase: 'M/A/E'`, `domain: 'field_work'`, `action: 'manage_manure'` (`registry/manure-storage.ts:126-128`) — source-verified |
| Provider-visible, no placeholder | Pass | `placeholder` unset, `agentSafe` unset → `isAgentAdmitted` true (`tools/registry.ts:1000-1007`) — source-verified |
| Exported schema admits every handler action | Pass | `action`/`verb` `anyOf` + per-action `if/then` for `register, haul, sell, pile, turn, apply, dispose` (`registry/manure-storage.ts:130-190`); `status` is accepted by the string enum-less `action` — source-verified |
| Exported schema admits every handler argument and alias | Partial | `facility_id` / `field_id` / `distance_km` normalize; the handler's `windrow_id` read (`registry/manure-storage.ts:333`) is **not** an alias and the closed schema rejects it — **CW-10** (source-verified) |
| `compost windrow` is a published storage kind | Fail | `MANURE_STORAGE_KINDS = { pit, lagoon, stockpile }` (`engine/manure-storage.ts:87-91`) — no `compost` kind; the prompt's `MANURE_STORAGE_KINDS/WASTE_DUTY_REGULATIONS/MANURE_PROFILE_BANDS` load is a described reality not present in source — source-verified |
| `compost windrow` is a published waste duty | Fail | `WASTE_DUTY_REGULATIONS` has `manure_storage` but no `compost`/`windrow` duty (`engine/waste-system.ts:814-866`) — source-verified |
| `MANURE_PROFILE_BANDS` has a compost profile | Fail | Four species bands only (`engine/manure-application.ts:38-66`); a windrow carries `feedstockSpeciesId` and resolves through `manureProfileIdForSpecies` (`:525`) — source-verified |
| Windrow caps | Pass | `MAX_COMPOST_WINDROWS = 12` checked in `buildCompostPile` (`engine/manure-storage.ts:~885`) and re-checked in both invariants (`invariants-extra.ts:1523`, `manure-invariants.ts:359`) — source-verified |
| Facility cap | Pass | `MAX_MANURE_FACILITIES = 12` checked in `registerManureFacility` (`engine/manure-storage.ts:359`) — source-verified |
| Reachable without hidden state | Pass | No `available`/`prerequisite` predicate; `register` needs only id/kind/capacityKg/cash; `pile` needs a registered facility with `levelKg >= feedstockKg` — source-verified |
| `get_mmp_status` exposes the facility | Partial | `manureManagementStatus` folds `manureStorageAnimalUnits(state)` into `animalUnitCapacity` (`manure-management.ts:237-244`) but its `facilities` rows come only from catalog/housing — **CW-12** (source-verified) |
| `get_waste_status` exposes the entity | Fail | `get_waste_status` derives only the `waste` pickup schedule (`tools/registry/operations.ts:79-190`); compost windrows never enter the waste seam — source-verified |
| `scout_field` exposes windrows | Partial | Publishes facility `fillFraction`/`daysToFull` and `manureStorageEnablingTool` (`tools/registry/field-work.ts:1014-1026`), not windrows; windrows appear only on `get_observation.manureReadiness.windrows` (`engine/observe.ts:5392-5414`) — source-verified |

## Complete trace

- **Public tool / action and exact schema:** `manage_manure` (`registry/manure-storage.ts:122-419`). `inputSchema`: `additionalProperties: false`, properties `action, verb, facilityId, kind, capacityKg, kg, distanceKm, feedstockKg, windrowId, fieldId, dry_run`; `allOf` requires `action` or `verb` plus per-action required keys. `register` requires `facilityId, kind, capacityKg`.
- **Registration and availability predicate:** one entry at order 19.1; `phase: 'M/A/E'`; no `available`/`prerequisite` gate, so it is offered in every morning/afternoon/evening window. `isAgentAdmitted` true.
- **Handler:** `manureStorageToolEntries` (`registry/manure-storage.ts:124`) switch on `action`; `register` calls `registerManureFacility`, `pile` calls `buildCompostPile`, `turn` calls `turnCompost`, `apply` calls `applyFinishedCompost`, `status` reads `dailyManureKg`, `manureReconciliation`, `daysToFull`, `mmpCadenceView`, `manureAlerts`.
- **Engine mutation:** `registerManureFacility` (`engine/manure-storage.ts:341`) validates kind/capacity/id/cap/cash, prices the facility (pit 1.2, lagoon 0.8, stockpile 0.4 c/kg) via `manureFacilityRegistrationCostCents` (`:319`), posts `storage` debit / `cash` credit, and appends `{ id, kind, capacityKg, levelKg: 0, conditionPct: 100 }`.
- **Scheduler / Night caller:** none for registration (synchronous). `advanceManureStorageNight` (`engine/manure-storage.ts:556`) is called by `createFinanceSystem` (`engine/finance-system.ts:184`).
- **Persisted state and invariants:** `extendedSystems.manureStorage = { facilities, windrows, hauls, massLedger }`; invariants `assertManureStorageState` (`state/invariants-extra.ts:1500`) and `assertManureStorageMassConservation` (`state/manure-invariants.ts:322`) run on every non-read result (`runner/dispatcher.ts:1660`).
- **Observation / alert:** `get_observation.manureReadiness` (`engine/observe.ts:5337-5435`) publishes `mmp`, `storageKinds`, `storage`, `windrows`, `massLedger`, `applications`; `manureAlerts` joins the alert tail (`engine/observe-views.ts:7625`).
- **Ledger / NAV settlement:** registration posts a balanced ledger pair; `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:54`) carries cost × condition into the structures bucket (`scoring.ts:882`, `:964`, `:1102`).
- **Exact source symbols:** `MANURE_STORAGE_KINDS`, `registerManureFacility`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_FACILITIES`, `manureStorageToolEntries`, `manureManagementStatus`, `manureStorageAnimalUnits`.
- **Evidence class:** source-verified.

## Findings referenced

- **CW-10 [Low]** — `manage_manure` schema/handler alias drift (`windrow_id`).
- **CW-12 [Medium]** — `get_mmp_status.facilities` omits registered storage facilities.

## What would change the verdict

If `compost windrow` were a first-class `MANURE_STORAGE_KINDS` value (or at least a published `WASTE_DUTY_REGULATIONS` duty and a `MANURE_PROFILE_BANDS` profile) and `get_mmp_status`/`scout_field` published the windrow rows, Stage 1 would be **Fully functional (source)**.
