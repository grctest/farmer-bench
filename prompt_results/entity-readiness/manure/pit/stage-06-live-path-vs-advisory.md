# Stage 6 — Live path versus advisory

## Scope

Verify `advanceManureStorageNight` is live in `finance-system.ts` and moves the pit balance nightly, and identify documented-but-uncalled helpers honestly.

## Evidence matrix

| Path | Live caller | Evidence |
|---|---|---|
| Night fill / overflow / compost cure | `createFinanceSystem` → `advanceManureStorageNight(next, ctx.clock, ctx.seed)` inside the Night composer (`src/farmbench/engine/finance-system.ts`). | `source-verified` |
| Waste night sweep | `settlementSweepsNight` → `advanceWasteNightTick(next, clock)` (`src/farmbench/engine/finance/lending-night.ts`). | `source-verified` |
| Structure / manure-facility condition wear | `createFinanceSystem` → `structuresWearNight(next, ctx)` every 30th day; lowers `facility.conditionPct` by `MANURE_FACILITY_MONTHLY_WEAR_PCT = 0.5`. | `source-verified` |
| MMP late sweep | `settlementSweepsNight` → `sweepMmpDeadlines(next, clock)`. | `source-verified` |
| Safety/freeboard guard | `manureStorageSafe` called from `manureAlerts` (freeboard alert) and `applyManure` (spread efficacy cut). | `source-verified` |
| Reconciliation / pooled draw | `manureReconciliation` called from `advanceManureStorageNight` and `manage_manure status`/`daysToFull`; `removeManureFromPool` + `drawManureFromStorage` called by apply, haul, pile and Night. | `source-verified` |
| Alerts / cadence | `manureAlerts` spread into `observe-views`; `mmpCadenceView` called from `manureAlerts`, `manage_manure status`, `manureReadinessObservation`; `mmpCadenceStatus` called from `manureManagementStatus`. | `source-verified` |
| Deadline / observation | `complianceRequirements`, `wasteCollectionDue` (`get_waste_status` + automation), `deadStockDeadlineHours`, `pollutionLiabilityCents` (`advanceWasteNightTick` and `wasteInspectionOutcome`). | `source-verified` |
| NAV | `manureFacilityNavValueCents` called from `computeDetailedNav` (`scoring.ts`), adding into `structures`; `manureFacilityNavCents` audit bucket. | `source-verified` |

## Documented / exported helpers with no live caller

- `mmpOverduePenaltyCents` (`src/farmbench/engine/manure-storage.ts`) has no caller in `src/` or `public/`; it is a convenience wrapper over `mmpCadenceView(...).overduePenaltyCents`. The live readout is `mmpCadenceView`. **Advisory / redundant helper** (`source-verified`).
- `wasteDutyRegulation` is only called inside `wasteInspectionOutcome`; its regulation text is not surfaced in a notice or status tool (the notice reports counts only). The table is not dead, but the disclosure is not agent-visible — **PIT-06 (Low)** (`source-verified`).
- `mmpCadenceStatus` is explicitly live through `manureManagementStatus` (not advisory) (`source-verified`).

## Trace

- **Public tools:** `manage_manure status`, `get_mmp_status`, `get_waste_status`, `scout_field`, `get_observation`, `get_manure_applications`.
- **Night caller:** `createFinanceSystem` (capital order last finance slot) and `settlementSweepsNight`.
- **Engine mutation:** `advanceManureStorageNight`, `advanceWasteNightTick`, `structuresWearNight`, `sweepMmpDeadlines`.
- **Persisted state:** `extendedSystems.manureStorage`, `manureStorageLastHerdKg`, `manureOverflowMarks`, `compliance.manureManagementPlan`, `programsState.applications`, `notices`, `ledger`.
- **Invariants:** `assertStateInvariants` (hub) → `assertManureStorageState`, `assertManureManagementPlanState`, ledger checks.
- **Observation:** `buildObservation`, `manureAlerts`, `complianceRequirements`, `get_waste_status`.
- **Ledger / NAV:** overflow fine, cure labour, filing fee, late penalty, facility NAV, soil nutrient state.
- **Exact symbols:** `advanceManureStorageNight`, `advanceWasteNightTick`, `structuresWearNight`, `sweepMmpDeadlines`, `manureStorageSafe`, `manureReconciliation`, `removeManureFromPool`, `drawManureFromStorage`, `manureAlerts`, `mmpCadenceView`, `mmpCadenceStatus`, `manureFacilityNavValueCents`, `mmpOverduePenaltyCents`.
- **Evidence class:** `source-verified`.

## Verdict

**Fully functional (source-only)** — the storage and compliance Night paths are live; the only registered-but-uncalled helper is the redundant `mmpOverduePenaltyCents` wrapper.
