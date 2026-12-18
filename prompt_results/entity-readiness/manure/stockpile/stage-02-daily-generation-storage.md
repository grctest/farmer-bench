# Stage 2 — Daily generation and storage dynamics

**Evidence frame:** seed `1`, `standard` ruleset, default opening, 365-day horizon (recorded, not executed). All rows **source-verified**.

**Verdict:** **Pass.**

## Public tool / action and exact schema

- `manage_manure action=status` — `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` `:210-260`, phase `M/A/E`, hand-written closed schema with `action|verb`. Discloses `dailyGenerationKg` (label `calibrated_per_head`) and `nightFillKg` (label `herd_pool_delta`) as two labelled estimators, plus facility `levelKg`, `capacityKg`, `fillFraction`, `freeboardKg`, `daysToFull`.
- No mutation tool writes facility `levelKg` directly; the Night path is the only fill authority.

## Registration and availability predicate

Same as stage 1: `manage_manure` is provider-visible, phase `M/A/E`, no `available`/`prerequisite` gate (`tools/registry.ts#availableToolsForState` :1054-1088). Status is reachable even before any facility exists (returns empty lists).

## Handler → engine mutation → persisted state

| Gate | Source symbol (exact) | Evidence |
|---|---|---|
| Per-head estimator | `src/farmbench/engine/manure-storage.ts#dailyManureKg` `:528-536` — sums `manureForDays(calibratedSpecies(speciesId), head, 1)` over `state.livestock`; `calibratedSpecies` `:307-315` maps species to `CalibratedSpeciesId` with dog and beef fallbacks. | source-verified |
| Single generation authority | `#herdManureKg` `:394-401`, `#manureReconciliation` `:447-466` — `fillKg = max(0, herdKg − lastHerdKg)`; negative deltas clamp to zero so field application cannot mint storage volume. | source-verified |
| Daily herd accrual | `src/farmbench/engine/livestock-tick.ts#advanceGroup` caller `:1650` sets `manureKgPerHead: animal.daily_manure_kg_per_head / 4`; `src/farmbench/engine/livestock.ts#applyGroupUpdate` `:318-341` adds `head × manureKgPerHead` to `herd.manureKg` four ticks/day. Catalog `animals.json#daily_manure_kg_per_head` matches the calibrated baselines (25/20/1.5/0.03/0.025/0.5). | source-verified |
| Night caller | `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` `:559-701`; invoked unconditionally from `src/farmbench/engine/finance-system.ts#createFinanceSystem` `:186` after `settlementSweepsNight` and before `covenantsNight`. | source-verified |
| Headroom fill + clamp | `:573-590` — `acceptedKg = min(generation, capacityHeadroomKg)`, `clampLossKg = max(0, generation − acceptedKg)`, headroom-proportional fill, `levelKg ≤ capacityKg`. | source-verified |
| Overflow fine (stockpile 8,000¢) | `:590-617` — once per facility per fill episode when `clampLossKg > 0` and level at capacity; `MANURE_STORAGE_KINDS[facility.kind].overflowFineCents`; `MANURE_OVERFLOW` notice with stable `uniqueNoticeId`; mark cleared only when `levelKg ≤ capacity × (1 − MANURE_PROVISIONAL_FREEBOARD_PCT)` (`:618-623`, freeboard const `:1161`). | source-verified |
| Synchronous draw reconciliation | `:538-556` `appliedTodayKg` excludes records stamped `storageDrawn` by the apply handler, so same-day generation is neither lost nor counted twice; `:570` draws before filling. | source-verified |
| Overflow mass leaves pool | `:692-700` `removeManureFromPool(stored, clampLossKg)`, then stamps `manureStorageLastHerdKg = herdManureKg(...)` and `manureOverflowMarks`. | source-verified |
| Year boundary | No year-scoped reset of `herd.manureKg` exists (`grep manureKg: 0` finds only `scenario.ts:234` and initial `livestock.ts:174`); `lastHerdKg` is an absolute kg snapshot, so the delta and levels persist across the day-365 rollover. (Static inference; no 365-day run performed.) | source-verified |
| Invariants | `state/manure-invariants.ts#assertManureStorageMassConservation` `:340-356` checks `filledKg − appliedKg − hauledKg − windrowFeedKg − clampLossKg ≈ Σ levelKg` (±1 kg); called from `state/invariants.ts:201` and `tick.ts:117`. | source-verified |

## Observation / alert

- `manage_manure action=status` publishes both estimators with explicit labels (`manure-storage.ts registry :219-222`) — a status read cannot be mistaken for the settlement figure.
- `manureAlerts` `:1185-1224` raises `manure:full:<id>` (severity high at ≥95%), `manure:unsafe_freeboard:<id>` via `waste-system.ts#manureStorageSafe` (`:450-466`), and `manure:reconciliation`.
- `observe.ts#manureReadinessObservation` `:3887-3900` exposes level/capacity/freeboard/days-to-full/overflow fine to `buildObservation`.

## Ledger / NAV settlement

- Overflow fine posts through `pay()` → `postLedgerEntry` debit `fines`, credit `cash`, recomputing `finance.cashCents` (`manure-storage.ts:251-298`, called `:593-599`).
- Compost cure labour is also paid here (`:653-667`, `COMPOST_CURE_LABOUR_HOURS`); see stage 3.
- Facility value remains in NAV via `scoring-nav-helpers.ts#manureFacilityNavValueCents`; condition decays in `finance/structure-wear-night.ts:33-46`.

## "Resolved since prior audit" (historical)

- The prompt's post-remediation note "single generation authority with labelled estimators" is confirmed current: `manureReconciliation().fillKg` is the Night authority and `manage_manure status` labels both estimators. Prior audit stage 2 (historical `stages.md:8`) was Pass; no regression found.
