# Stage 10 - Byproducts and manure

**Verdict: fully functional** for the broiler manure flow (accrual -> storage -> application/sale). One Low economic gap remains: the per-head handling wage is posted for swine only. Finding: **BR-13 (Low)**.

Run identity as in `README.md`; no run was executed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock action=remove_manure`; `apply_manure`; `haul_manure`; manure storage tools (`register_manure_facility`); `sell_bulk_lot`. |
| Reachable | pass | The broiler has `daily_manure_kg_per_head: 0.03`; `manure-storage.ts` maps poultry species to their own storage kind and `manure-application.ts` maps broiler to `poultry_dry_litter`. |
| Executed | pass | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` accrues `animal.daily_manure_kg_per_head / 4` into `herd.manureKg` each tick through `updateLivestock`; `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` fills storage from the herd pool delta on the Night pass (`src/farmbench/engine/finance-system.ts`). |
| Effective | pass | Manure accumulates, storage capacity and overflow fines are enforced, application respects setback/winter/frozen-ground rules through `manureHandlingEconomics`, and bedding is a separate flow (`straw-bedding` inventory draw at Night). |
| Observable | pass | `manureReconciliation` (herd vs storage vs last night fill), `daysToFull`, `manureAlerts`, `dominantManureSpecies`. |
| Settled | pass | Handling/application/haul post ledger entries; overflow posts a fine once per facility mark. |
| Repeatable | pass | `manureKg` is persisted and carried across the phase and year boundary; `manureStorageLastHerdKg` reconciles the next fill. |

## Trace

| Step | Exact source symbol | Evidence class | Detail |
|---|---|---|---|
| Tool/schema | `manage_livestock action=remove_manure`; `apply_manure`; `haul_manure` | source-verified | `storageDays`, `distanceKm`, `groundFrozen`, `snowCoverCm`, distance to water/well/house are bounded arguments. |
| Availability | herd present; manure domain activates once a manure management plan is filed (`src/farmbench/engine/active-domains.ts`). | source-verified | Herd-pool removal does not require the manure domain; storage does. |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#removeManureLivestock`; `src/farmbench/engine/manure-storage.ts#removeManureFromPool`, `#drawManureFromStorage`, `#haulManure` | source-verified | Handling cost from `manureHandlingEconomics`, not caller cents. |
| Engine mutation | `herd.manureKg`, storage facility `levelKg`, mass ledger, windrows | source-verified | Overflow clamps and marks.
| Scheduler/Night caller | `advanceManureStorageNight` in the finance Night chain | source-verified | Fill from the herd-pool delta; drawdown from same-day applications.
| Persisted state/invariants | `extendedSystems.manureStorage*`, `manureStorageLastHerdKg`, `manureOverflowMarks` | source-verified | Facility level <= capacity; reconciliation is non-negative.
| Observation | `manureReadinessObservation` in `buildObservation`; `manureAlerts`; `get_observation` | source-verified | - |
| Ledger/NAV | `contractor_expense`/cash on removal; fines for overflow; storage facilities are NAV structures (`manureFacilityNavValueCents`) | source-verified | - |

## Findings

- **BR-13 (Low)** - `MANURE_HANDLING_CENTS_PER_HEAD_DAY` is only posted for swine in `advanceHerdForTick`; broiler manure accrues with no handling wage even though its byproduct can be sold.

## Notes

- Broiler manure nutrient content is carried by the `poultry_dry_litter` profile on the application path; bedding (straw) and manure stay distinct because bedding is consumed from inventory by the livestock system and manure is produced into `herd.manureKg`.
- A fixed-seed tick would persist manure across the phase boundary by construction (`manureKg` is a herd field; storage is `extendedSystems`), but that is not runtime-probed here.
- Not re-probed: an actual manure application.
