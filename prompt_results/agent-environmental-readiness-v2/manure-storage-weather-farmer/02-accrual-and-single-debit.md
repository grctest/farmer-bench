# 02 Accrual and single debit

## Scope

Does `dailyManureKg` derive volume from per-head baselines and are applications drawn
once, never double-debited?

Docs: `lat.md/environmental-systems.md#Manure management`,
`lat.md/environmental-systems.md#Manure storage and valorization`.

Source: `src/farmbench/engine/manure-storage.ts#dailyManureKg`,
`src/farmbench/engine/manure-storage.ts#advanceManureStorageNight`,
`src/farmbench/engine/manure-storage.ts#removeManureFromPool`,
`src/farmbench/engine/manure-storage.ts#drawManureFromStorage`,
`src/farmbench/tools/registry/manure.ts` (`apply_manure`), and
`src/farmbench/engine/calibrated-livestock.ts#manureForDays`.

## What works (runtime-probed)

- `dailyManureKg` sums `manureForDays(calibratedSpecies(herd.speciesId), herd.head, 1)`
  from `SPECIES_LIFECYCLE_BASELINES`. On seed 1 the 60-head layer flock reports
  `dailyGenerationKg: 2` (60 × 0.025 = 1.5 → `Math.round`).
- The livestock tick accrues the same rate: `manureKgPerHead = animal.daily_manure_kg_per_head / 4`
  per phase (`src/farmbench/engine/livestock-tick.ts`), which is 0.025 kg/head/day for a layer.
  One full `advance_one_day` moved the herd pool from 0 to 1.48125 kg (mortality trims it
  below 1.5), and the Night pass credited the storage from that same pool
  (`levelKg: 1`, `manureStorageLastHerdKg: 1`).
- **Single debit is real.** `apply_manure` sets `storageDrawn: true` on the record and
  calls both `removeManureFromPool` and `drawManureFromStorage` synchronously. On the
  probe, applying 1 kg moved the herd pool 1.48125 → 0.48125 and the storage 1 → 0
  (`storageDrawn: true`, `remainingManureKg: 0.48125`). Running the Night pass again
  left the level at 0 — `appliedTodayKg` skips `storageDrawn === true`, so the mass is
  not debited twice.
- The Night fill uses the live herd-pool delta (`manureReconciliation().fillKg`), not a
  second per-head estimate. That is why field application and storage cannot diverge.

## What is broken or missing for an AI agent

**F-07 — `dailyManureKg` maps some herds onto the wrong baseline.**
`calibratedSpecies` (`src/farmbench/engine/manure-storage.ts:305`) only recognises
`layer`, `broiler`, `sheep`, `swine` and `guardian_dog`; everything else falls back to
`beef_cow_calf` (25 kg/day). A `feedlot` herd (catalog value 20 kg/day) is reported at
25, and `swine_nursery` (0.8) / `swine_sow` (2.2) are reported at 1.5. Direct engine
check on seed 1:

| herd | `dailyManureKg` | catalog expected |
|---|---|---|
| 100 feedlot | 2500 | 2000 |
| 100 swine_sow | 2500 | 220 |

The Night fill is unaffected (it uses the pool delta), so this is an advisory error
that propagates into `manage_manure status.dailyGenerationKg` and `daysToFull`.

**Minor inconsistency in the two reads.** `apply_manure` draws from the herd pool
(`availableManureKg = herd.manureKg`) and *also* calls `drawManureFromStorage`, while
`haulManure`/`buildCompostPile` cap against `facility.levelKg` and only remove
`min(kg, herdManureKg(state))` from the pool. That is defensible ("the facility level
is the stored-mass authority"), but it means a herd pool that has been partly applied
can diverge from the facility level by the propagated delta in `manureStorageLastHerdKg`;
an agent sees `herdKg` and `storageKg` differing in `manure:reconciliation`.

## How to fix

- Replace the ad-hoc `calibratedSpecies` switch with a shared `herdSpeciesToCalibrated`
  mapping that covers `feedlot → beef_feedlot`, `swine_nursery → swine_nursery`,
  `swine_sow → swine_sow`, `dairy_cow → dairy_cow`; reuse the same mapping in the
  livestock accrual and manure-storage modules so the estimate equals the tick rate.
- In `apply_manure`, clamp the storage draw to the pool draw (`removedKg`) or expose the
  reconciliation variance as `storageVarianceKg` so the agent can see a completed sync.
- Add a regression test asserting `dailyManureKg(state)` equals the per-day accrual
  from `SPECIES_LIFECYCLE_BASELINES` for every catalog species.

## Evidence

- `runtime-probed`: `probes/probe-accrual-single-debit.seed1.ts` →
  `probes/probe-accrual-single-debit.seed1.out`.
- `source-verified`: `dailyManureKg`, `advanceManureStorageNight`, `appliedTodayKg`,
  `storageDrawn`, `manureReconciliation`.
