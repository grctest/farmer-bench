# Stage 10 — Byproducts and manure

Evidence class: `source-verified` (2026-12-28). Verdict: **Fully functional (source)**.

## What is expected

Each sheep produces ~1 kg manure/head/day. It accumulates into a store via the tick (persisting across phase/year boundaries), can be land-applied with correct nutrient content and setback/capacity rules, and is distinct from paddock-rest/parasite bookkeeping.

## Evidence matrix

| Gate | Observation | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `apply_manure` (field application); `manage_manure` (`register`, `status`, `haul/sell`, `pile`, `turn`, `apply`, `dispose`); `sell_bulk_lot` | `src/farmbench/tools/registry/manure.ts`; `registry/manure-storage.ts:125` | source-verified |
| Reachable | `apply_manure` reads `herd.manureKg` and rejects `manureKg > availableManureKg` | `manure.ts` ~240–262 | source-verified |
| Reachable | `manage_manure` register requires an available capacity; haul/sell reads stored kg | `manure-storage.ts` ~125–300 | source-verified |
| Executed | Tick accrues `manureKg += head × (daily_manure_kg_per_head / 4)` per phase (catalog 1 kg/head/day for sheep) | `livestock-tick.ts:1665`; `livestock.ts:321` | source-verified |
| Executed | Night `MANURE_HANDLING` labor debit `MANURE_HANDLING_CENTS_PER_HEAD_DAY × head` posted once per herd-night (`MANURE-HANDLING:<id>:<year>-<day>` once-key) | `livestock-tick.ts:1704–1735` | source-verified |
| Executed | Applying manure removes kg from the herd pool (`removeManureFromPool`), draws from storage if present, validates units/profile, computes nutrients and applies soil updates | `manure.ts` ~410–620; `manure-application.ts` | source-verified |
| Effective | Nutrient content comes from `MANURE_PROFILES` (per-species), not caller labels; setback/winter rules (`MANURE_SETBACK_FT`, `MANURE_WINTER_RULES`) enforced | `manure-application.ts` | source-verified |
| Effective | Paddock rest tracks separate `PaddockState` (`restDays`, `parasiteLoad`, `forageKgHa`); paddock grazing does not add to `herd.manureKg` | `grazing.ts`; `livestock-tick.ts` | source-verified |
| Observable | `get_herd_status`/observation surfaces manure (`manureKg`), and `get_manure_applications`/`get_mmp_status` show applied/mpp status | `observe.ts`; `manure.ts` tools | source-verified |
| Settled | Manure sale credits cash once (`manage_manure action=sell` mints a settled lot); application adjusts soil N/P/K with no double-counting | `manure-storage.ts`; `manure.ts` | source-verified |
| Durable | `herd.manureKg` persists on the herd across ticks/phases/year; `manureStorage` persists in `extendedSystems` | `state/herd-state.ts:146`; `manure-storage.ts` | source-verified |
| Repeatable | Continuous accrual and repeated application/sale; `0.25-day` per tick granularity replicates daily 1 kg/head | `livestock-tick.ts` | source-verified |

## Trace

`advanceHerdForTick` (Night) → `updateLivestock` (`manureKgPerHead = daily_manure_kg_per_head / 4`) → `herd.manureKg` grows by head × 1 kg/day; Night bills handling labour once per herd-night. The agent then either calls `apply_manure` (herd pool → field, nutrient profile + setbacks + winter/frozen/rain warnings) or `manage_manure action=sell` (storage haul, once-keyed cash) — both operate on persisted kg, not a caller estimate.

## Findings

None open in this stage.

## Required verification

A fixed-seed probe should confirm `herd.manureKg` grows by 1 × head per day, survives the phase/year boundary, `apply_manure` rejects a quantity above the pool without charging, and `manage_manure action=sell` credits cash exactly once.
