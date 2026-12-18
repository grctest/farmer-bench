# Stage 7 — Observation and alerts (`lagoon`)

**Verdict: Pass.** **Evidence class: source-verified** (no runtime probe).

The lagoon is disclosed through four live surfaces: `manage_manure status`, `buildObservation` (`manureReadinessObservation`), `scout_field`, and the MMP/waste status tools. All prior "no field-scout facility read" caveats are resolved.

## Evidence matrix

| Gate | Status | Exact evidence |
|---|---|---|
| `manureAlerts` live | Pass | Called by `observe-views.ts:5062` (observation alert array) and by `manage_manure status` (`tools/registry/manure-storage.ts:211,254-257`). |
| `mmpCadenceView` live | Pass | `manure-storage.ts:1363-1368`, `observe.ts:3857`, `tools/registry/manure-storage.ts:253`. |
| `wasteCollectionDue` live | Pass | `tools/registry/operations.ts:144,152` inside `get_waste_status`. |
| `buildObservation` discloses lagoon fill/fines | Pass | `manureReadinessObservation` (`observe.ts:3847-3934`): `storageKinds` with `overflowFineCents` (lagoon 18,000), `storage` rows with `capacityKg`, `levelKg`, `fillPct`, `freeboardKg`, `daysToFull`, `overflowFineCents`, `conditionPct`, `enablingTool`. |
| Scouting discloses lagoon | Pass | `scout_field` publishes `manureStorage: [{facilityId, fillFraction, daysToFull}]` and `manureStorageEnablingTool: 'manage_manure'` (`tools/registry/field-work.ts:973-985`). |
| Next enabling tool disclosed | Pass | `validateRegisteredToolReference('get_mmp_status')`, `('manage_manure')`, `('get_manure_applications')` at `observe.ts:3858-3862`; `noticeEnablingTool` maps manure/MMP/waste codes to registered tools (`observe-alerts.ts:4513-4519`); `manureAlerts` supply `enablingTool` fields (`manure-storage.ts:1169-1175`). |

## Complete trace

- **Public tool/action and schema.** `manage_manure action:status` (closed schema, M/A/E); `get_mmp_status` (compliance, `'*'`); `get_waste_status` (operations, `'*'`); `scout_field` (field_work); `get_observation`/`buildObservation` (observe, `'*'`).
- **Registration/availability.** All single registrations and provider-visible; status/scouting tools are ungated and available from any phase.
- **Handler → engine mutation.** Read-only — no state change. `manage_manure status` calls the same engine views used by settlement (`manureAlerts`, `manureReconciliation`, `mmpCadenceView`, `daysToFull`).
- **Scheduler/Night caller.** None for reads; alerts are derived from persisted state and re-evaluated each observation.
- **Persisted state & invariants.** Reads from `extendedSystems.manureStorage`, `extendedSystems.compliance.manureManagementPlan`, `programsState.applications`, `extendedSystems.waste`, and field state. No writes.
- **Observation/alert.** `manure:full`, `manure:unsafe_freeboard`, `manure:reconciliation`, `manure:mmp_overdue`, `manure:cured`, `manure:turn_due` (`manure-storage.ts:1185-1268`); waste collection missed / spill / notice-fine / inspection alerts carry enabling tools through `noticeEnablingTool` (`observe-alerts.ts:4513-4519`). `buildObservation` also publishes the pollution rider and MMP cadence (`observe.ts:3874-3881`).
- **Ledger/NAV settlement.** None (read-only). Enabling-tool references are validated against provider-visible registry names at construction (`tools/registry.ts:973-975`), so an advertised next tool is registered.
- **Exact source symbols.** `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue`, `buildObservation`, `manureReadinessObservation`, `noticeEnablingTool`, `validateRegisteredToolReference`, `scout_field`, `get_mmp_status`, `get_waste_status`.

## Resolved since prior audit

The prior caveat "no field-scout facility read of fill or days-to-full" is resolved: `scout_field` now emits `manureStorage` rows with `daysToFull` (`field-work.ts:973-985`) and `buildObservation` emits the full facility view (`observe.ts:3847-3901`). See `findings-and-fixes.md`.
