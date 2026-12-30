# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree with fixed-seed
(`1`) runtime probes.

## Environment

- Bun 1.5.0, repository `/workspace/farmer-bench`.
- No live model provider was called; probes called the engine and dispatcher directly.
- Probe scripts ran from `/tmp`; repository source/tests were not modified.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/forage.ts#FORAGE_STORAGE` | yes | yes (re-exported; defined in `forage-constants.ts`) | yes | 20 |
| `src/farmbench/engine/forage.ts#baleForage` | yes | yes | no (private, reached via `applyForageWorkOrderCompletion`) | 2 |
| `src/farmbench/engine/forage.ts#advanceForageNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes | 5 |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 94 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |

Additional symbols verified: `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE`,
`src/farmbench/engine/forage.ts#WET_BALING_SEVERE_MOISTURE_PCT`,
`src/farmbench/engine/forage.ts#FORAGE_COMBUSTION_MAX_LOSS_SHARE`,
`src/farmbench/engine/forage.ts#forageLotSaleBlockReason`,
`src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`,
`src/farmbench/engine/state/invariants-extra.ts#assertForageState`.

## Night-tick wiring

- `src/farmbench/engine/labor-system.ts#runNightDomainPasses` calls
  `advanceForageNight(next, clock, seed)` on the owner-night path.
- `src/farmbench/engine/agronomy.ts` calls `advanceStoredCropQuality(...)` when
  `context.completedClock.phase === 'night'`.
- The `forage.spoilage` and `forage.combustion` streams are published in
  `src/farmbench/core/rng.ts#RNG_STREAMS`.
- A full `endPhase` run (seed `1`) landed on the Night tick after three phase advances and
  shrank the lot 18,987 → 16,209 kg, confirming the wiring is live in `runTick`.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md#Forage enterprise` | yes |
| `lat.md/crop-operations.md#Hauling and storage` | yes |
| `lat.md/environmental-systems.md#Manure storage and valorization` | yes |
| `lat.md/weather.md#Daily weather` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |

The four focus docs were read in full; the remaining non-test `lat.md` docs were consulted
for wiring (`simulation.md`, `state-model.md`). No `lat.md/plans`, `lat.md/deferred`,
`lat.md/tests` or `lat.md/.cache` files were read.

## Test run

`bun test` over the four forage/baler suites on 2026-12-29: **60 pass, 15 fail**.

| File | Pass | Fail |
|---|---|---|
| `tests/unit/engine/forage.test.ts` | 5 | 5 |
| `tests/unit/engine/wave-e-agent-readiness.test.ts` (forage cases) | 0 | 5 |
| `tests/unit/entity-readiness/crops-alfalfa.test.ts` | 33 | 1 |
| `tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts` | 21 | 4 |

Failure causes (all test-fixture drift against newer guards, not silent patrols):

- `forageSourceMatches` refuses `alfalfa` on a field with no matching crop stand, so
  `forage.test.ts`'s `settled()`/`readyWindrow()` and `wave-e-agent-readiness.test.ts`'s
  `spoiledBale()` mow on a bare field and return `NO_FORAGE_STAND` (10 failures).
- `advanceForageNight` now drops depleted lots, and `assertForageState` requires a backing
  inventory row; `crops-alfalfa.test.ts` ALF-02's damp fixture has neither an inventory row
  (1) and `equipment-baler-hay-equipment.test.ts` BALER fixtures lack stands/rows (3).
- `equipment-baler-hay-equipment.test.ts` BALER-016/017/018 asserts a source string that no
  longer exists in `machinery.ts` (1).

## Summary

- Anchors checked: 6; missing: 0; unexported: 1 (`baleForage`, an internal helper).
- lat.md references unresolved: 0.
- Runtime probes: seed `1` all five checks exercised; no model provider.
- Result: storage physics live and effective; see
  [runtime-probe.md](runtime-probe.md) and [findings-and-fixes.md](findings-and-fixes.md).

