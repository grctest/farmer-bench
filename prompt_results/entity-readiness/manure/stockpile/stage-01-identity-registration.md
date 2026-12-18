# Stage 1 — Identity and registration

**Evidence frame:** seed `1`, `standard` ruleset, default opening, 365-day horizon (recorded, not executed). All rows **source-verified** unless labelled otherwise.

**Verdict:** **Pass** (with Low caveats L-03 result disclosure and L-04 table identity).

## Public tool / action and exact schema

- `manage_manure` — `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries`, order 19.1, domain `field_work`, action `manage_manure`, phase `M/A/E`. Hand-written closed `inputSchema` (`additionalProperties: false`) with properties `action|verb`, `facilityId`, `kind` (enum `pit|lagoon|stockpile`), `capacityKg` (number ≥ 1), `kg` (integer ≥ 1), `distanceKm` (≥ 0), `feedstockKg` (integer ≥ 1), `windrowId`, `fieldId`, `dry_run`; `allOf` requires `action` or `verb` and conditionally requires `facilityId`+`kind`+`capacityKg` for `register`.
- `get_mmp_status` — `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`, order 41, domain `compliance`, phase `*`, read-only; generated schema, no required args.
- `get_waste_status` — `src/farmbench/tools/registry/operations.ts#operationsToolEntries`, order 40, domain `operations`, phase `*`, read-only.
- `scout_field` — `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; publishes a `manureStorage` row (see stage 7).
- No `stockpile`-named tool exists; stockpile is a *kind* inside `manage_manure`, which is the intended single surface.

## Registration and availability predicate

- Registry assembly: `src/farmbench/tools/registry.ts#orderedTools` spreads `manureToolEntries` (line 165) and `manureStorageToolEntries` (line 166); `TOOL_BY_NAME` (line 908) throws on duplicate names at module load — exactly one `manage_manure` registration exists.
- `providerVisibleTools()` (registry.ts:968) admits it (`placeholder !== true`, `agentSafe !== false`); `exportToolSchemas()` (registry.ts:1157) exports the closed schema with `dry_run` injected because `field_work` is in `DRY_RUN_DOMAINS` (registry.ts:235-247).
- `availableToolsForState()` (registry.ts:1054) applies phase lookup, `available`/`prerequisite` predicates and `LIVESTOCK_ONLY_TOOLS`. `manage_manure` and `apply_manure` declare no `available` predicate and are not in `LIVESTOCK_ONLY_TOOLS` (registry.ts:1041-1051), so a stockpile can be registered on a farm with **no livestock** in `M/A/E`; `get_mmp_status`/`get_waste_status` are phase `*`. No hidden opening-state gate.

## Handler → engine mutation → persisted state

| Gate | Source symbol (exact) | Evidence |
|---|---|---|
| Kind + overflow band | `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS` `:89-93` — `stockpile: { label: 'Solid stockpile', overflowFineCents: 8_000 }`; pit 12,000, lagoon 18,000 → stockpile is the smallest fine. | source-verified |
| Capacity price | `#MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY` `:318-324` — `stockpile: 0.4`, lagoon 0.8, pit 1.2 → cheapest per kg. | source-verified |
| Priced registration | `#manureFacilityRegistrationCostCents` `:327-340` (whole cents, finite positive capacity, rejects unknown kind); `#registerManureFacility` `:343-391` (duplicate id `ALREADY_CONTAINED`, `MAX_MANURE_FACILITIES` cap `RECORD_CAP_EXCEEDED`, cash check `INSUFFICIENT_FUNDS`, balanced `pay()` debit `storage`/credit `cash`). | source-verified |
| Record cap | `MAX_MANURE_FACILITIES = 12` `manure-storage.ts:111`. | source-verified |
| Facility record | `#ManureFacilityRecord` `:118-124` — `id`, `kind`, `capacityKg`, `levelKg`, `conditionPct`; registered at `levelKg: 0`, `conditionPct: 100` (`:383`). | source-verified |
| Handler | `src/farmbench/tools/registry/manure-storage.ts` `:185-209` `case 'register'`: validates `kind ∈ {pit,lagoon,stockpile}`, `numberArg(capacityKg)`, delegates to `registerManureFacility`. | source-verified |
| Persisted seam | `ExtendedSystemsState.manureStorage` (`ManureStorageState`: facilities/windrows/hauls/massLedger) `manure-storage.ts:173-186`; `withStorage()` `:216-222`. | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` calls `assertManureStorageState` (`:200`) and `assertManureStorageMassConservation` (`:201`); `invariants-extra.ts#assertManureStorageState` `:1376-1480` validates unique ids, caps, `kind ∈ {pit,lagoon,stockpile}`, `1 ≤ capacity`, `0 ≤ level ≤ capacity`; `state/manure-invariants.ts#assertManureStorageMassConservation` `:322-364`. `runTick` calls `assertStateInvariants` at `tick.ts:117`. | source-verified |
| MMP linkage | `src/farmbench/engine/manure-management.ts#manureStorageAnimalUnits` `:45-56` converts registered capacity kg → AU via `MANURE_STORAGE_AU_PER_KG_CAPACITY` (`:35-36`), feeding `#manureManagementStatus` `:238-249`. | source-verified |
| NAV | `src/farmbench/engine/scoring-nav-helpers.ts#manureFacilityNavValueCents` `:46-58` prices registration cost × condition; documented inside the `structures` bucket (`lat.md/scoring.md:29`). | source-verified |

## Observation / alert

- `get_mmp_status` returns `manureManagementStatus(state, catalog.animals)` including `animalUnitCapacity` (which includes storage AU), `effectiveAnimalUnits`, threshold 500, fee quotes and `facilities` (`compliance.ts:783-797`).
- `src/farmbench/engine/observe.ts#manureReadinessObservation` `:3847-3914` publishes each facility's `id`, `kind`, `label`, `capacityKg`, `levelKg`, `fillPct`, `freeboardKg`, `daysToFull`, `overflowFineCents` (8,000 for stockpile), `conditionPct` and validated `enablingTool: 'manage_manure'`; plus MMP cadence with `enablingTool: 'get_mmp_status'`.
- `src/farmbench/engine/manure-storage.ts#manureAlerts` `:1169-1269` emits `manure:full:*`, `manure:unsafe_freeboard:*`, `manure:reconciliation`, `manure:mmp_overdue` (`enablingTool: 'file_report'`), and windrow turn/cure alerts.

## Ledger / NAV settlement

- Registration posts a balanced ledger entry via `pay()` → `postLedgerEntry` (`manure-storage.ts:251-298`) debiting `storage`, crediting `cash`, and recomputes `finance.cashCents` from `accountBalanceCents`. NAV carries the derated registration cost (condition decays monthly via `src/farmbench/engine/finance/structure-wear-night.ts:33-46`).

## Caveats

- **L-03:** `manage_manure action=register` returns only `{ facilityId }` (`manure-storage.ts registry :198-203`), dropping `result.data.costCents` from `registerManureFacility` (`:389`). Priced state is real but not disclosed in the tool result.
- **L-04:** `MANURE_STORAGE_KINDS` (kind), `MANURE_PROFILE_BANDS` (species nutrient profile, `manure-application.ts:37-66`) and `WASTE_DUTY_REGULATIONS` (duty `manure_storage`, `waste-system.ts:814-866`) are three distinct tables; there is no single `stockpile` row across all three. This is the documented M-06 caveat, not a runtime blocker.

## "Resolved since prior audit" (historical)

- Prior audit's stage-1 row (historical: `stages.md` line 7) reported the priced kind and cap as Pass; current source re-verifies the same constants and adds the storage→MMP AU bridge and NAV bucket as live callers. No prior stage-1 defect was open.
