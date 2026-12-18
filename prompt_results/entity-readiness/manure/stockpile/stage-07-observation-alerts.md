# Stage 7 — Observation and alerts

**Evidence frame:** seed `1`, `standard` ruleset, default opening, 365-day horizon (recorded, not executed). All rows **source-verified**.

**Verdict:** **Pass.**

## Public tool / action and exact schema

- `get_observation` — `src/farmbench/tools/registry/observe.ts#observeToolEntries` order 0, phase `*`, read-only; generated schema with paged identity/filter keys.
- `manage_manure action=status` — closed schema, `M/A/E`.
- `get_mmp_status` (`compliance.ts`, phase `*`), `get_waste_status` (`operations.ts`, phase `*`), `get_spill_status` (`operations.ts`, order 41, phase `*`), `scout_field` (`field-work.ts`).
- `get_notices` (paged, cap 200) surfaces the dated Night notices.

## Registration and availability predicate

All are provider-visible and phase-appropriate; status/scout/read tools are not domain-gated, so a stockpile-only farm can observe it without a herd.

## Handler → engine mutation → persisted state (observation chain)

| Gate | Source symbol (exact) | Evidence |
|---|---|---|
| Stockpile readiness view | `src/farmbench/engine/observe.ts#manureReadinessObservation` `:3847-3914` — emits `storageKinds` (all three overflow fines incl. 8,000 for stockpile), per-facility `capacityKg`, `levelKg`, `fillPct`, `freeboardKg`, `daysToFull`, `overflowFineCents`, `conditionPct` and validated `enablingTool`; MMP `annualUpdateDue/Overdue`, `overduePenaltyCents`, `recordCount`, `thresholdAu`, `enablingTool: get_mmp_status`; pollution rider premium; windrow `stage: turning|curing|ready`. | source-verified |
| Observation integration | `manureReadinessObservation` is assembled into `buildObservation` (`observe.ts#buildObservation`); validated tool refs via `enabling-tool-integrity.ts#validateRegisteredToolReference` (`:3858-3862`). | source-verified |
| Alert integration | `src/farmbench/engine/observe-views.ts:5062` spreads `manureAlerts(state)` into the published alert list. | source-verified |
| Storage alerts | `src/farmbench/engine/manure-storage.ts#manureAlerts` `:1169-1269` — near-full (≥80% or ≤7 days), unsafe freeboard via `waste-system.ts#manureStorageSafe`, reconciliation herd/storage/fill, MMP overdue with `file_report`, windrow cured/turn-due. | source-verified |
| Scout read | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` `scout_field` result `:973-985` — `manureStorage: [{ facilityId, fillFraction, daysToFull }]` and `manureStorageEnablingTool: 'manage_manure'`. | source-verified |
| Waste collection due | `src/farmbench/engine/waste-system.ts#wasteCollectionDue` `:135-145`; `operations.ts#get_waste_status:92-192` publishes `due`, `collectionDay`, `collectionDaySource` and `nightSweep.dueDay/dueYearIndex/enablingTool: collect_waste`. | source-verified |
| Notice enabling tools | `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:4512-4520` maps `MANURE_OVERFLOW → manage_manure`, `MMP_ANNUAL_UPDATE_LATE → file_report`, `COLLECTION_MISSED → collect_waste`, `SPILL_PENALTY/NOTICE_FINE/WASTE_INSPECTION → contain_spill/get_waste_status`; `noticeEnablingTool` (`:4562-4580`) prefers the notice's own `enablingTool`. | source-verified |
| Deadline horizon | `observe-alerts.ts#NAMED_DEADLINE_HORIZON_DAYS = 60`, `resolveDate`/`obligationDeadline` (per `lat.md/environmental-systems.md:57`); MMP/notice deadlines reach the observation wall. | source-verified |
| Basis labels | Observation numbers carry `ObservationBasis` (`observe.ts:37`) with advisory/persisted labels; `manureReadinessObservation` reads persisted state, not forecasts. | source-verified |

## Ledger / NAV settlement

Observation tools are pure reads; no ledger or NAV mutation. The enabling tools they name (`manage_manure`, `file_report`, `collect_waste`) are the registered mutations that settle cash/inventory.

## "Resolved since prior audit" (historical)

- Prior audit F-02 ("no field-scout read of facility fill or days-to-full", historical `findings-and-fixes.md:13-18`) is **RESOLVED / source-verified current**: `field-work.ts#scout_field` now publishes `manureStorage[].fillFraction` and `daysToFull` with `manureStorageEnablingTool: 'manage_manure'` (`:973-985`), and `observe.ts#manureReadinessObservation` (`:3847-3914`) exposes the full stockpile readiness view. Neither is a mere re-export.
- The only L-03 observation nit is that `manage_manure action=register` does not echo the computed cost in its result; registration cost remains observable through cash/NAV.
