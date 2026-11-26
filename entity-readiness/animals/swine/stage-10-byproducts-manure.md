# Stage 10 — Byproducts and manure

**Stage verdict: Partially functional.** Swine's 1.5 kg/head/day manure is accrued into `herd.manureKg` each tick, a 2¢/kg catalog product price exists, and a full manure profile/setback/nutrient application path can credit fields once. But handling labour is explicitly unmodelled, the accrued kilograms are not themselves a saleable stock with a persisted nutrient ledger, and the crop credit path is separate from herd manure. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| 1.5 kg/head/day accrues and persists | source-verified | `animals.json:105`; `livestock-tick.ts:1066,1087` (`manureKgPerHead: animal.daily_manure_kg_per_head / 4`); `livestock.ts#updateLivestock:175` | pass |
| Manure stock with realistic N/P/K content | source-verified | `manure-application.ts#MANURE_PROFILE_BANDS:38-69`, `#calculateManureNutrients`, `manureProfileIdForSpecies:102` (`swine`→`swine_liquid_pit`) | pass for the application profile, not for accrued herd kg |
| Land application respects setback and nutrient plan | source-verified | `manure-application.ts#manureSetbackCheck`, `#MANURE_SETBACK_M`, `#validateManureApplicationRecordUnits`; `manure-invariants.ts` | pass |
| Crop side receives credited nutrients, never double-credited | source-verified | `crop-nutrients.ts#applyCropNutrientUptake`; `manure-management.ts` annual records; no direct link from `herd.manureKg` to a field lot | partial |
| `assertStateInvariants` catches negative/duplicated manure stock | source-verified | `invariants.ts:291-316` (`assertManureApplicationRecords`, `assertManureManagementPlanState`), `:807-812` unique ids, `:854+` non-negative herd `manureKg` (`invariants-livestock.ts:266-271`) | pass |
| Losing manure value when ill-managed is visible in ledger | source-verified | `manure-storage.ts#dailyManureKg`, `#advanceManureStorageNight` (overflow charge, compost), `#haulManure`; `livestock-tick.ts:1088-1089` NOTE: handling labour not modelled | partial (**SW-15**) |
| Manure catalog price consumed at settlement | source-verified | `livestock.json:195-208` (2¢/kg); `sell_product manure` via `sellLivestockProduct` | pass if a lot exists |

## Public tool / action and exact schema

- `apply_manure` — `fieldId`, `manureKg`, `applicationMethod`, `distanceToWellM`, `distanceToWaterM`, `distanceToSensitiveM`, `waterClass`, `groundFrozen`, `snowCoverCm`, `hoursToIncorporation`, `incorporatedWithin24hSameDate`, `emergencyDnrVariance` (`tools/registry/manure.ts`; keys in `input-schema-fallbacks.json` `apply_manure`).
- `manage_manure` / `manureStorageToolEntries` (`tools/registry/manure-storage.ts`) — register facility, haul, apply compost, status.
- `get_mmp_status`, `sell_product product=manure`.

## Registration / availability predicate

`apply_manure` registered in field_work/manure domain (`registry.ts:145`); `manage_manure` in advanced systems; `sell_product` requires livestock domain; all M/A/E.

## Handler

`apply_manure` derives N/P/K from a persisted profile, checks setback/winter bans, consumes accumulated manure records and updates field N/P/K (`manure-application.ts`, `engine/manure.ts`). The optional `manure-storage` seam generates volume from per-head baselines and books overflow/compost.

## Engine mutation

`herd.manureKg`, `state.compliance.manureApplicationRecords`, `manureManagementPlan`, field soil N/P/K, inventory manure lots, ledger overflow/freight charges.

## Scheduler / Night caller

`runTick:80` → livestock tick accrual; `advanceManureStorageNight` in Night domain passes (`labor-system.ts#runNightDomainPasses`); `sweepMmpDeadlines` nightly (`compliance.ts`).

## Persisted state + invariants

`invariants.ts:291-316`, `manure-invariants.ts`, `invariants-livestock.ts:266-271`; `assertStateInvariants:89` on tick and read.

## Observation / alert

`manureAlerts` (`manure-storage.ts`) feeds `buildObservation` (`observe-views.ts:2148`); `get_mmp_status`, `get_manure_applications` publish applications and standing (`environmental-systems.md:9-17`).

## Ledger / NAV settlement

`manure` catalog price 2¢/kg applies to a sold lot; field nutrient credit changes yield potential and thus crop revenue, not a direct NAV bucket. No handling wage is charged in the tick (`livestock-tick.ts:1088-1089`).

## Exact source symbols

`livestock-tick.ts#advanceHerdForTick:536` (`:1066,1087-1089`); `manure-application.ts#calculateManureNutrients`, `#manureSetbackCheck`, `#manureProfileIdForSpecies:102`; `manure-storage.ts#dailyManureKg`, `#advanceManureStorageNight`, `#manureAlerts`; `manure-management.ts#manureManagementStatus`; `invariants.ts#assertStateInvariants:89`; `scoring.ts#computeNav:635`.

## Gaps

- **SW-15 (Low)** — handling labour explicitly not modelled and accrued `herd.manureKg` is not a stock with its own saleable nutrient record; value loss on mishandling is not posted to the ledger.
