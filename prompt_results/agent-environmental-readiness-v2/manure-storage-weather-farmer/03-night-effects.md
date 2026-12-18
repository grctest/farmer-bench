# Stage 3 — Night effects

Question: does the Night pass charge overflow and cure compost with booked turn labour?

Re-audit after remediation. Static audit only: no test or season was run.

## What works

- **source-verified** `advanceManureStorageNight` runs inside the Night finance composer (`src/farmbench/engine/finance-system.ts:186`, gated to `clock.phase === 'night'` at `:140`).
- **source-verified** the fill is headroom-proportional: `fillKg = acceptedKg × headroomKg / capacityHeadroomKg` (`src/farmbench/engine/manure-storage.ts:580-589`), so one facility cannot absorb everything while others stay empty. The prompt's "even fill split" claim holds.
- **source-verified** when the pool exceeds headroom, each full facility pays its kind's `overflowFineCents` **once**, guarded by `manureOverflowMarks`, and emits a `MANURE_OVERFLOW` notice (`src/farmbench/engine/manure-storage.ts:590-617`). The mark clears only once the level falls to `capacity × (1 − 0.1)` (`:618-623`).
- **source-verified** uncured windrows draw a seeded temperature (`src/farmbench/engine/manure-storage.ts:626-645`), and the cure transition at `turnCount ≥ 3 && age ≥ 60` books `COMPOST_CURE_LABOUR_HOURS` plus all accumulated turn hours in cash (`:650-677`).
- **source-verified** the mass ledger books `filledKg: generation` and `clampLossKg`, and the excess is then removed from the herd pool (`:678-700`), so the facility/ledger identity holds.
- **source-verified** structures wear covers manure facilities monthly (`src/farmbench/engine/finance/structure-wear-night.ts:21,33-52`).

## Gaps

- **source-verified** compost cure reads no weather at all: the heat draw is a fixed `bernoulli(0.4, …)` plus noise (`src/farmbench/engine/manure-storage.ts:626-645`), and `advanceManureStorageNight` receives no weather input. A frozen winter windrow cures at the same odds as a summer one. This is old finding F2, still present.
- **source-verified** overflow beyond headroom is destroyed, not routed: `clampLossKg = generation − acceptedKg` is removed from the herd pool with no spill record, liability or second-facility routing (`src/farmbench/engine/manure-storage.ts:579, 689-692`). Old finding F4, still present.
- **source-verified** the overflow fine has no connection to the waste spill system: no `WasteSpillRecord`, no pollution liability, no containment duty. The only consequence is the flat per-kind fine and a notice.
- **source-verified** facility condition decays 0.5 points every 30 days and nothing repairs it: `manage_manure` has no repair action, and capacity and overflow risk ignore condition entirely. Only `manureFacilityNavValueCents` prices it (`src/farmbench/engine/scoring-nav-helpers.ts:46-58`).
- **source-verified** turn labour is cash-deferred: `turnCompost` increments `labourHours` but posts no ledger entry (`src/farmbench/engine/manure-storage.ts:936-982`); cash posts only at cure. A windrow that never cures never pays its turn hours, and the cure posting charges no owner hours.
- **source-verified** the overflow-mark hysteresis uses `MANURE_PROVISIONAL_FREEBOARD_PCT`, whose own contract says it is "used only by the alert/surface layer, never by the calibrated overflow fine math" (`src/farmbench/engine/manure-storage.ts:1161` vs `:619-620`).

## Fix

- Scale compost heat odds/temperature by the day's mean temperature from the regime-aware weather read in `advanceManureStorageNight` (thread a `DailyWeather` parameter from the finance context, or reuse `weatherForStateRead`), and let frozen days pause curing.
- Route `clampLossKg` to any facility with headroom before destroying it; for the remainder, open a bounded spill/containment record through `src/farmbench/engine/waste-system.ts` so overflow carries a liability path instead of one flat fine.
- Add `manage_manure action:repair` that prices a condition restore (mirroring `repair_structure`) and derate effective capacity or raise overflow hazard below a condition floor.
- Post turn labour at turn time (or accrue a payable), and charge cure hours through the wellbeing seam.
- Replace the `MANURE_PROVISIONAL_FREEBOARD_PCT` read in the mark-clearing branch with an explicit hysteresis constant, or update the contract comment.

## Evidence

**source-verified** = read in this checkout. No runtime probe was run.
