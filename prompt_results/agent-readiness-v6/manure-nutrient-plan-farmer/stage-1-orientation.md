# Stage 1 — Orientation

Goal: prove an agent can ground itself before acting: read MMP applicability, retained
applications, storage fill and field nutrients from the public surface, all agreeing
with each other.

## Tools traced

| Tool | Order / domain / phase | Handler | Availability | Evidence |
|---|---|---|---|---|
| `get_mmp_status` | 41 / `compliance` / `*` | `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` → `manureManagementStatus` | unconditional, no `available` predicate | source-verified |
| `get_manure_applications` | 21 / `observe` / `*` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` | unconditional | source-verified |
| `manage_manure` (`status`) | 19.1 / `field_work` / `M/A/E` | `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` | unconditional in `M/A/E`; there is no `available` gate | source-verified |
| `get_field_status` | 1.5 / `observability` / `*` | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` | unconditional | source-verified |

All four resolve as single registry entries; `TOOL_BY_NAME` throws on duplicates, so no
shadow registration exists.

## Applicability arithmetic (source-verified)

`src/farmbench/engine/manure-management.ts#manureManagementStatus`:

1. `configuredFacilities` = `state.extendedSystems.compliance.manureFacilities` (or the
   `standard` default from `STARTING_FACILITIES_BY_CONFIG`) plus every `state.housings`
   entry carrying a catalog `facilityId`. Unknown ids become
   `facilityWarnings: unknown_manure_facility:<id>` and are skipped (no throw).
2. `contributingAu = design_head_capacity × au_factor` for `is_cfo` facilities only.
3. `animalUnitCapacity = Σ contributingAu + manureStorageAnimalUnits(state)`.
   `manureStorageAnimalUnits` = `round(Σ facility.capacityKg × (1 / 25) × 100) / 100`
   because `SPECIES_LIFECYCLE_BASELINES.beef_cow_calf.manureKgPerHeadPerDay = 25`
   (`src/farmbench/engine/calibrated-livestock.ts`).
4. `herdAnimalUnits = Σ max(0, herd.head) × auPerHeadForSpecies(herd.speciesId)`.
5. `effectiveAnimalUnits = max(animalUnitCapacity, herdAnimalUnits)` — **the greater of
   design-plus-storage capacity and live herd is what `mmpRequired` and every fee use.**
6. `mmpApplicable` = `effectiveAnimalUnits > MMP_ANIMAL_UNIT_THRESHOLD` (500).
7. `animalUnitCapacity` (not effective) is what the winter-spread gate receives in the
   application path.

Opening `standard` state: 400 AU swine facility + 0 AU apiary + 0.3 AU layers ⇒
`effectiveAnimalUnits = 400`, `mmpRequired = false`, `classification = safo_exempt`,
`initialFilingStatus = not_required`. The persona must either add livestock or register
storage: at 0.04 AU per kg of storage design capacity, a 2,501 kg pit crosses 500 AU and
a 15,000 kg pit reaches the 1,000 AU construction-permit threshold (see F-07).

## Read agreement

| Read | Published from | Agrees? |
|---|---|---|
| `get_mmp_status` | `manureManagementStatus(state, catalog.animals)` | baseline |
| `manage_manure status` → `mmpCadence` | `mmpCadenceView(state)` (`mmpCadenceWindow` with grace 30) | **disagrees** with `get_mmp_status` on due-vs-overdue timing (F-01) |
| `get_manure_applications` | `state.extendedSystems.compliance.manureApplicationRecords` | yes — same array written by `apply_manure` |
| `get_field_status` | `field.soil.nitrogenKgHa` / `phosphorusKgHa` (`observability.ts:628-629`) | yes — `apply_manure` writes via `applyNutrients` |
| `manage_manure status` fill | `facility.levelKg`, `daysToFull` | yes, but `alerts` returns id strings only (F-06) |
| observation `manureReadiness` | `manureReadinessObservation` in `observe.ts` | yes; included only once a plan, storage or application record exists |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed — one registry entry, correct phase/domain | Pass | `complianceToolEntries`, `observeToolEntries`, `manureStorageToolEntries`, `observabilityToolEntries` |
| Reachable — no hidden state to call | Pass | no `available` predicate, no prerequisite domain; `get_field_status` is `*` |
| Executed — handler mutates/reads real state | Pass | handlers call `manureManagementStatus`, `manureAlerts`, `manureReconciliation` |
| Effective — reads consume persisted truth | Pass with caveat | `get_mmp_status` uses state-derived AU; status-with-storage readout only |
| Observable — state, prerequisites, next tool | Partial | `enablingTool: get_mmp_status` in `file_report` refusals; `manage_manure status` drops alert text |
| Settled / durable | n/a (read stage) | — |
| Repeatable | Pass | pure reads |

## Outcome

Fully functional as a read/orientation surface, with two defects: the MMP cadence
grace-window disagreement (F-01) and the status read's id-only alerts (F-06).

Evidence classes: `source-verified` for every row; runtime behaviour not re-probed.

