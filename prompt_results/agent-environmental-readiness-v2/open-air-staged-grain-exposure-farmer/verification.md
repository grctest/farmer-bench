# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree with
fixed-seed runtime probes. Seed `1`; no live model provider was called.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/farmbench` |
|---|---|---|---|---|
| `src/farmbench/engine/drying.ts#openAirExposureLossBu` | yes | yes | yes | 6 |
| `src/farmbench/engine/drying.ts#OPEN_AIR_UNCOVERED_MULTIPLIER` | yes | yes | yes | 2 |
| `src/farmbench/engine/drying.ts#OPEN_AIR_VERMIN_MULTIPLIER` | yes | yes | yes | 2 |
| `src/farmbench/engine/drying.ts#WET_BIN_SPOILAGE_RATE_PER_HOUR` | yes | yes | yes | 4 |
| `src/farmbench/engine/drying.ts#grainNightShrinkLoss` | yes | yes | yes | 4 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 40 |
| `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C` | yes | yes | yes | 15 |
| `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY` | yes | yes | yes | 2 |
| `src/farmbench/engine/lender.ts#recordWarehouseReceipt` | yes | yes | yes | 3 |

Notes on callers:

- `openAirExposureLossBu` has one production caller
  (`market-system.ts` → `grainNightShrinkLoss` → `grainNightShrinkLossBase`);
  the other occurrences are the `openAirSpoilageBu` / `openAirLossBu` aliases
  and the public engine barrels.
- `grainNightShrinkLoss` has one production caller (`market-system.ts:686`);
  `grainNightShrinkLossBase` is module-private.
- `WET_BIN_SPOILAGE_RATE_PER_HOUR` is used by `grainNightShrinkLossBase`,
  `grainStorageRiskReadout` and `wetBinSpoilageBu` consumers.

## Source files cited

- `src/farmbench/engine/drying.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/storage-logistics.ts` — present
- `src/farmbench/engine/markets.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/observe-views-slices.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/tools/registry/storage.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/harvest-logistics.ts` — present
- `src/farmbench/engine/finance-system.ts`, `lender.ts`, `postharvest.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md#Yield and harvest` | yes |
| `lat.md/machinery-labor.md#Machinery, labor, and stores` | yes |
| `lat.md/weather.md#Daily weather` | yes |
| `lat.md/finance.md#Night settlement` | yes |

## Runtime probes

| Probe | Stage | Seed | Command | Result summary |
|---|---|---|---|---|
| `probes/probe-orientation.seed1.ts` | 1 | 1 | `bun` | staged lots have no staged/cover/vermin readout; observation hides them; `nextDaySpoilagePct` = 3 for every lot |
| `probes/probe-exposure.seed1.ts` | 2 | 1 | `bun` | staged 10,000 bu → 26 bu (0.26%), grade US No. 1 → US No. 3; wet staged → 296 bu; rain == dry; `covered: true` ignored |
| `probes/probe-wet-bin.seed1.ts` | 3 | 1 | `bun` | wet clock 6 / 11 / 15 / 24 h; night loss 296 bu; limit notices fire |
| `probes/probe-night-writer.seed1.ts` | 4 | 1 | `bun` | 1 ledger entry/night, NAV drop == ledger, grade + `storageLossPct` persist, no once-key on double-run |
| `probes/probe-profit.seed1.ts` | 5 | 1 | `bun` | 14 nights: staged 325,157c vs binned 375,331c vs prepped 386,631c vs 1-night-then-binned 329,810c |

Each `.out` file is stored next to its `.ts` script under `probes/`.

## Summary

- Anchors checked: 9
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probes executed: 5 (seed 1)
- Runtime stages verified: 5 / 5

## Implementation verification (2026-12-30)

Implemented and verified all findings in `findings-and-fixes.md`. The focused
regression file is `tests/unit/engine/open-air-staged-grain-readiness.test.ts`.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/open-air-staged-grain-readiness.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/w3-storage.test.ts tests/storage-bin-prep.test.ts` | 27 pass, 0 fail |
| `bun test tests/unit/engine/open-air-staged-grain-readiness.test.ts tests/unit/engine/markets-finance.test.ts` | 25 pass, 0 fail |
| `bun test tests/unit/engine/chunk-t4-binprep.test.ts -t "store_grain"` | 1 pass, 0 fail |

Covered behaviors:

- Persisted `StagedExposureState` with `cover_grain` and `bait_pile` actions,
  pricing, owner-hours gate, multipliers, and clearing on `store_grain`.
- Staged-lot visibility in `grainStorageView` / `Observation.storage.lots` and
  branch-accurate `nextDaySpoilagePct` / next-Night exposure.
- Wet staged hazard composition and 24 priced wet hours.
- Bounded rain/humidity weather multiplier strictly above dry nights.
- Calibrated nightly grade-aging threshold.
- Per-lot/per-day Night idempotency and once-keyed ledger loss posting.
- Fractional loss carry across Nights so prep remains consequential.
- Cart assignment annotating the harvested lot and harvest shortfall notice.
- `lat.md/crops.md#Open-air staged grain` documentation.

No golden hashes were regenerated; no full repository suite was run.

