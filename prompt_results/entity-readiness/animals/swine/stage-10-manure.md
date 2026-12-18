# Stage 10 - Byproducts and manure

**Verdict: Partially functional.**

**Evidence basis:** source-verified. Runtime not re-probed (operator constraint).

**Persona record:** seed `farmbench-swine-audit-01`; ruleset `realism_v1`;
detail `individual`; opening `standard`; horizon 365 days.

## What the design intends

Swine produce 1.5 kg manure/head/day carrying recoverable N/P/K, persisted as a
stock with realistic nutrient content. Land application respects setback and
nutrient-plan rules, the crop side receives credited nutrients exactly once, and
`assertStateInvariants` catches negative or duplicated manure stock. Losing
manure value when ill-managed is visible in the ledger.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `apply_manure`: `herd_id`, `field_id`, `manure_kg`, `application_method`, calibrated inputs (`hours_to_incorporation`, `water_class`, `incorporated_within_24h_same_date`, `permanent_vegetated_buffer_ft`, `snow_cover_cm`, `ground_frozen`, `emergency_dnr_variance`) | `src/farmbench/tools/registry/manure.ts` (order 84) | `applyManure` | removes herd pool + storage kg, adds field N/P/K and organic matter, appends a manure application record | none | `manureKg >= 0`; application records validated by `assertManureApplicationRecords` | `setbackBreach`, `setbackWarnings`, winter assessment | field nutrient credit; no cash at application | `src/farmbench/tools/registry/manure.ts#applyManure` | source-verified |
| Exposed | `get_manure_applications` / manure status reads | same group | read paths | none | none | none | records | none | same | source-verified |
| Exposed | storage facilities: haul, compost/windrow, overflow status | manure/storage registry | storage handlers | storage level, windrows, hauls | Night | `assertManureStorageMassConservation` | overflow notice | overflow fine | `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` | source-verified |
| Reachable | herd manure accrues `animal.daily_manure_kg_per_head / 4` each tick = 1.5 kg/head/day at four phases | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (`manureKgPerHead`) | Night/daily tick | `herd.manureKg` | `advanceHerdForTick` | non-negative reserve invariant | n/a | none | `src/farmbench/engine/livestock.ts#updateLivestock` | source-verified |
| Reachable | application requires a positive backed amount in the herd pool (`INSUFFICIENT_INVENTORY` otherwise) and valid acres <= field acres | `applyManure` lines 240-277 | handler | none on refusal | none | none | coded rejection | none | same | source-verified |
| Executed | synchronous mass debit: removes from herd pool and from storage mirrors, marks `storageDrawn: true`, so the Night pass skips the record | `removeManureFromPool`, `drawManureFromStorage`, `appliedTodayKg` | handler + Night | herd pool, storage level, mass ledger | Night storage pass | storage ledger reconciles | none | none | `src/farmbench/engine/manure-storage.ts#drawManureFromStorage` | source-verified |
| Executed | nutrient calculation from a per-species profile; swine uses `swine_liquid_pit` (provisional 50 lb N / 1,000 gal basis) | `src/farmbench/engine/manure-application.ts#MANURE_PROFILES` | handler | `applyNutrients(field.soil, scaled)` | none | field soil N/P/K >= 0 | n/a | no double credit: record keeps gross nutrients with `efficacyFactor` explicit | same | source-verified |
| Effective | setbacks: water (200/50/800 ft by class and buffer), well, house; a breach is priced as an efficacy cut and recorded, not a hard block | `manureSetbackCheck`, `MANURE_SETBACK_FT` | handler | `efficacyFactor` | none | record `setbackBreach`/warnings | warnings | lower nutrient credit | `src/farmbench/engine/manure-application.ts#manureSetbackMetres` | source-verified |
| Effective | winter split rule from snow/frozen/emergency variance and state-derived animal units; caller AU ignored | `winterAssessment`, `mmpStatus` | handler | efficacy | none | record | winter assessment | none | same | source-verified |
| Effective | MMP requirement read from design capacity plus live herd AU; a plan-required farm is reported | `manureManagementStatus` | handler | none | compliance Night | filings validated | `planRequired` | late-plan penalty | `src/farmbench/engine/manure-management.ts#manureManagementStatus` | source-verified |
| Effective | swine manure handling wage 1 cent/head/day posts at Night from `MANURE_HANDLING_CENTS_PER_HEAD_DAY` | `livestock-tick.ts` swine block | Night | ledger labor/cash | Night | ledger balances | none | labor debit | `src/farmbench/engine/livestock-constants.ts#MANURE_HANDLING_CENTS_PER_HEAD_DAY` | source-verified |
| Observable | `manureReconciliation` publishes herd kg, storage kg, last herd kg and un-stored fill | `src/farmbench/engine/manure-storage.ts#manureReconciliation` | read path | none | none | none | reconciliation view | none | same | source-verified |
| Settled | `assertLivestock` rejects negative/non-finite manure; `assertManureStorageMassConservation` checks the storage ledger within 1 kg and bounded collections | invariant hub | Night validation | none | Night | herd and storage invariants | n/a | none | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`, `src/farmbench/engine/state/manure-invariants.ts#assertManureStorageMassConservation` | source-verified |
| Repeatable | records and storage collections are capped (`MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS` per year) | storage module | Night | bounded | Night | invariants | overflow | none | same | source-verified |

## Trace

1. Each tick `updateLivestock` adds `daily_manure_kg_per_head / 4` (= 0.375 kg at
   1.5 kg/day) to `herd.manureKg`; four phases give 1.5 kg/head/day.
2. At Night the storage pass computes `generation = herdKg - lastHerdKg`, fills
   facilities up to capacity, records clamp loss and fines on overflow, and
   stores `manureStorageLastHerdKg`. The herd pool remains as the live mirror.
3. `apply_manure` validates field, herd, kg, acres and method, computes the
   swine profile nutrients, applies setbacks and the winter rule, applies
   scaled N/P/K to the field, removes the kg from the herd pool and the storage
   mirror, and appends an invariant-validated record.
4. `advanceManureStorageNight` skips records marked `storageDrawn`, so the same
   kilograms are not charged twice.
5. The swine handling wage is posted at Night; a large swine herd therefore
   carries a visible byproduct cost.
6. `assertLivestock` and `assertManureStorageMassConservation` run on the
   persisted state.

## Findings

- **SW-15** (Low): the manure handling wage is charged only to swine.
- **SW-13** (Low): the swine facilities are manure templates without cost or
  stage gating.
- Manure nutrient values are explicitly `provisional` (the profile and the
  catalog both say estimate/low), so N/P/K credits are not calibrated evidence.

## Stage verdict rationale

The manure stream is persisted, credited to fields once, priced for handling,
bounded, and invariant-checked; setbacks are real but soft ("free will with
fines"), and the nutrient values are provisional. That is a working but partial
byproduct loop.
