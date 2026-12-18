# Stage 10 - Byproducts and manure

Verdict: **Functional** for the manure flow as implemented: production accrues on the herd,
storage and field application draw from the same pool, nutrient content is computed from a
calibrated profile, and setbacks are checked. Notes: layer manure handling is not charged the
published per-head handling wage (swine only), and bedding is a distinct litter condition,
not a manure input.

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
|---|---|---|---|---|
| 10.1 | A hen produces 0.025 kg manure/day | committed-artifact | `animals.json:16`; `calibrated-livestock.ts:103-108` (`manureKgPerHeadPerDay: 0.025`) | Confirmed |
| 10.2 | `advanceHerdForTick` accrues manure on the herd | source-verified | `livestock-tick.ts:1650` (`animal.daily_manure_kg_per_head / 4`), `livestock.ts:318` | Confirmed |
| 10.3 | Manure persists across the phase boundary | source-verified | `HerdState.manureKg` is a persisted field (`state/herd-state.ts:146`) written every tick; bounded by `assertLivestock` (`invariants-livestock.ts:536-545`) | Confirmed |
| 10.4 | Manure can be applied to land | source-verified | `tools/registry/manure.ts:216,711,847` (`applyManure` draws `removeManureFromPool`); `spatial-nutrients-spray-health.ts:1003-1034` `applyManureToZones` | Confirmed |
| 10.5 | Manure can be stored | source-verified | `manure-storage.ts:393-506` (`herdManureKg`, `removeManureFromPool`, `drawManureFromStorage`); auto-scraper `automation-effects.ts:414-466` | Confirmed |
| 10.6 | Nutrient content is computed from a calibrated profile | source-verified | `manure-application.ts:11-91,432-527` | Confirmed |
| 10.7 | Spreading respects setbacks | source-verified | `manure-application.ts:559-694` (stream/well/house setbacks, warnings `setback_breach:*`) | Confirmed |
| 10.8 | Capacity rules bound storage | source-verified | `manureStorageFor`/facilities level vs capacity (`manure-storage.ts:380-505`); `assertManureStorageMassConservation` (`invariants.ts:201`) | Confirmed |
| 10.9 | Bedding and manure are distinct flows | source-verified | Litter is `speciesDetail.litterConditionPct` (`species-husbandry.ts:960-987`); manure is the tick accrual; no conversion path between them found | Confirmed |
| 10.10 | Stale bedding does not silently become saleable manure | source-verified | No code path converts litter to `manureKg`; staleness only costs health | Confirmed |
| 10.11 | Layer manure carries its published handling cost | source-verified | `MANURE_HANDLING_CENTS_PER_HEAD_DAY` is posted only for `swine` (`livestock-tick.ts:1689-1714`) | **Low finding LH-F21** |

## Trace

- **Public tools/actions** - `manage_manure` (storage/apply), `manage_manure_storage`,
  `set_automation` (auto-scraper), `applyManure` through the manure registry.
- **Registration/availability** - the `manure` domain is active when a manure management
  plan is filed (`active-domains.ts:25-30`); the tools are registered in
  `manureToolEntries`/`manureStorageToolEntries`.
- **Handler** - `applyManure` (`registry/manure.ts:216`), storage actions
  (`registry/manure-storage.ts`).
- **Engine mutation** - herd `manureKg` decrement, storage facility level, field
  `manureKgHa`, soil nutrient pools.
- **Scheduler/Night caller** - the livestock daily tick accrues manure; the Night automation
  pass moves it to storage; no separate Night manure settlement for layers.
- **Persisted state and invariants** - `HerdState.manureKg`, `manureStorage` facilities and
  mass ledger, field application records; `assertManureStorageState`,
  `assertManureStorageMassConservation`, `assertManureApplicationRecords`.
- **Observation/alert** - manure pool/reconciliation readouts (`manureReconciliation`),
  storage capacity warnings.
- **Ledger/NAV settlement** - manure storage structures are assets; application is a field
  input (no direct cash); swine handling posts a labor/cash entry.
- **Exact source symbols** - `manureKg`, `manureKgPerHead`, `herdManureKg`,
  `removeManureFromPool`, `drawManureFromStorage`, `applyManureToZones`,
  `manureForDays`, `assertManureStorageMassConservation`.
- **Evidence class** - source-verified / committed-artifact. No runtime probe.
