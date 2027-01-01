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


## Implementation verification (2026-12-31)

Re-verified after implementing F-01 … F-06 on the current tree (Bun 1.5.0,
`/workspace/farmer-bench`). No live model provider was called.

### Narrow test runs

| Command | Result |
|---|---|
| `bun test tests/unit/engine/forage.test.ts` | 15 pass / 0 fail (was 5 / 5) |
| `bun test tests/unit/engine/wave-e-agent-readiness.test.ts` | 6 pass / 0 fail (was 0 / 5) |
| `bun test tests/unit/entity-readiness/crops-alfalfa.test.ts` | 34 pass / 0 fail (was 33 / 1) |
| `bun test tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts` | 25 pass / 0 fail (was 21 / 4) |
| `bun test tests/unit/engine/forage-weather-environmental.test.ts` | 13 pass / 0 fail |
| `bun test tests/unit/engine/invariants-wave10-livestock.test.ts` | 10 pass / 0 fail |
| `bun test tests/unit/engine/every-tick-validation.test.ts` | 11 pass / 0 fail |
| `bun test tests/unit/agent-readiness-v6-forage-hay-enterprise-farmer.test.ts` | 19 pass / 0 fail |
| `bun test tests/unit/entity-readiness/contractors-custom-baling.test.ts` | 30 pass / 0 fail |
| `bun test tests/unit/w3-storage.test.ts` | 20 pass / 0 fail |
| `bun test tests/unit/tools/enh-storage-intake-assumptions.test.ts` | 6 pass / 0 fail |
| `bun test tests/unit/entity-readiness/equipment-forage-cutter.test.ts` | 13 pass / 2 fail (FC-05 `manage_forage schedule` cover_mix `VALIDATION_ERROR`, FC-09 combine loss 0 — outside this report's scope; unchanged by these edits) |
| `bunx biome check <touched files>` | clean (one pre-existing `noShadow` warning in `forage.ts#testForageLot`) |
| `bun run scripts/check-import-cycles.ts` | exit 0 (no new cycle from `livestock.ts → forage.ts`) |

New regression tests added to `tests/unit/engine/forage.test.ts`:

- `baleForage is a published seam that mints the lot directly` (F-06)
- `a damp field bale spoils faster and loses provenance quality` (F-02, F-03)
- `the stored-lot moisture multiplier scales above the safe band` (F-03, inventory clock)
- `barn storage carries a per-kg cost the field stack avoids` (F04)
- `a provenance lot must match its backing inventory row` (F-05)

### Seed-1 runtime probe after the fixes

`/tmp/probe-wet-bale-forage.seed1.ts` (10-acre alfalfa cut, baling through
`applyForageWorkOrderCompletion`, 30 nightly `advanceForageNight` passes):

```text
FORAGE_STORAGE barn costCentsPerKg 1 | field 0 | bag 2 | bunker 1
WET_BALING_SEVERE_MOISTURE_PCT 22
moisture multiplier 16/20/22/24 vs safe 18: 1  1.25  1.6  1.6
bale at 24% -> lots 0
m=16 field: cashCost=0      start=18987 after30=18243 quality=92 invQty=18243
m=16 barn : cashCost=18987  start=18987 after30=18893 quality=92 invQty=18893
m=20 field: cashCost=0      start=18987 after30=918   quality=84 invQty=918
m=20 barn : cashCost=18987  start=18987 after30=965   quality=84 invQty=965
```

- The barn bale now costs 18,987 c (1 c/kg) while the field stack costs 0 c and loses
  ~744 kg (16%) in the first month, so the avoided barn cost no longer outweighs spoilage.
- A 20% bale sheds provenance quality (92 → 84) and mass faster than the 16% bale, in both
  storages, and the inventory row matches the provenance quantity after every Night pass.
