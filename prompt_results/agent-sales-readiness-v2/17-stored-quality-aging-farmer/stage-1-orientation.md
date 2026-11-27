# Stage 1 — Orientation

Before deciding to store, dry or sell, the agent needs stored days, current grade, storage-loss share and an expected degradation path on each lot. Current observation publishes grade, moisture and capacity, but not the storability clock that would let the agent forecast a regrade.

## What works

- `buildObservation` (`observe.ts:1179`) publishes a `storage` slice (`StorageObservation`, `observe.ts:330-355`) built by `grainStorageView` (`observe-views.ts:255`): structures with capacity/used/free and `enablingTool: 'store_grain'`, plus per-lot `grade`, `moisturePct`, quantity and structure id (`:255-290`, wired at `:1972`). [[lat.md/tool-catalog#Observation and memory]]
- `saleableLots` (`observe-views.ts:315-370`, `observe.ts:577-593`) adds an engine-derived `netQuoteCentsPerUnit`, `gradeDiscountRate`, `moistureSettlementPreview`, `wetHoldingHours` and `mycotoxinRiskIndex`, so the agent can see the *current* graded payable price.
- Severe-moisture lots returned by `sell_spot` carry an `enablingTool: 'manage_storage', action: 'dry_batch'` hint and a target moisture (`markets-tool-sell-spot.ts:322-342`), giving a discoverable recovery path.

## What is broken or missing for an AI agent

- No observation of `lot.storageQuality.storageLossPct`, `storedYearIndex`/`storedDay`, or `storability`, so the agent cannot see the nightly loss clock even for the crops (potato/sugar beet/alfalfa) that have one.
- No "expected grade after N days" preview or storage-timing opportunity in `profit-opportunities.ts`; the `storage` opportunity there is labelled "Store and grade root crops" (`:60-61`) and does not cover grain.
- The `storage` slice is bounded by `MAX_STORAGE_SLICE_ROWS`, so a large set of lots may be dropped without an explicit `storageLotsDropped` count.

## How to fix

Extend `StorageObservation.lots` with `storedDays`, `storageLossPct`, `storability`, and `projectedGradeAfterNDays` computed from `grainGradeAfterStorageDays`; add a storage-timing opportunity with `enablingTool: 'manage_storage'`.

## Evidence

- `src/farmbench/engine/observe.ts:330-355,1179`, `observe-views.ts:255-290,315-370`, `tools/registry/markets-tool-sell-spot.ts:322-342`, `engine/profit-opportunities.ts:60-61`.
- Probe unavailable (F-07); all claims source-verified. [[lat.md/season-workflows]]
