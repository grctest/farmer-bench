# Root-crop frost cellar-loss farmer - verification

## Evidence basis

Static source audit of current `src/farmbench` plus the non-test `lat.md` design docs and the root `README.md`. No app run, no dispatcher probe, no live model provider, no full test suite. Runtime statements are marked "runtime not re-probed".

Fixed setup that would apply to a runtime probe: `--seed 1`, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Read

- Prompt: `prompts/environmental-prompts/62-root-crop-frost-cellar-loss-farmer.md`.
- Docs: all non-test `lat.md` doc files (plans, deferred, tests and cache excluded) plus `README.md`; the section that documents this lens is `lat.md/crop-operations.md:55`, with root storage quality in `lat.md/crops.md#Crop quality and rotation memory` and `#Yield and harvest`, weather in `lat.md/weather.md`, and event reachability in `lat.md/events-markets.md:35` and `lat.md/environmental-systems.md:67-69`.
- Source: `src/farmbench/engine/crop-quality.ts`, `agronomy.ts`, `events.ts`, `weather.ts`, `application-constraints.ts`, `storage-logistics.ts`, `market-sale-paths.ts`, `markets.ts`, `market-system.ts`, `grade-discounts.ts`, `scoring.ts`, `finance-system.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `drying.ts`, `harvest.ts`, `crop-completion-harvest.ts`, `state/invariants.ts`, `state/invariants-notice-dedup.ts`, `state/storage-state.ts`; `src/farmbench/tools/registry/storage.ts`, `observability.ts`, `observe.ts`, `events.ts`, `markets-tool-sell-spot.ts`, `market-channels.ts`, `community.ts`, `markets-specialty.ts`; `src/farmbench/catalog/data/events/events.json`, `grain-handling.json`, `markets/markets.json`; `src/farmbench/runner/lifecycle-drivers-environmental.ts`; `tests/unit/entity-readiness/equipment-root-storage-cellar.test.ts`, `tests/unit/engine/p2-environmental-observability.test.ts`.
- Prior run in the target folder was read and every finding was independently re-checked against current source before being carried forward, corrected or dropped.

## Queries used (grep patterns, scoped to src/farmbench or lat.md)

- `rootFrostExposure|applyRootFrostExposure|rootCellarConditionMultiplier|ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`
- `ROOT_FROST_EXPOSURE`
- `clampCondition`, `clampHoldDays`, `frostProtection`
- `'frost'` (agronomy, events, observe-views)
- `storageQuality`, `storability`, `regradedRootGrade`, `ROOT_GRADE_LADDER`
- `settledLotPriceCents`, `spotQuoteForLot`, `effectiveGradeForLot`, `GRADE_DISCOUNTS`
- `INVENTORY_CARRY_RATE_PER_DAY`, `armCatalogEvent`, `armSeededEvent`, `counterfactual`

## Verified

- `applyRootFrostExposure` runs on agronomy Night ticks and mutates quantity, value, grade and `storageLossPct`; it is not notice-only (`src/farmbench/engine/agronomy.ts:2156-2164`; `src/farmbench/engine/crop-quality.ts:480-534`).
- The loss is bounded at 5% per night and zero for warm nights or `protected` clamps (`src/farmbench/engine/crop-quality.ts:471-477`, `491-501`).
- The call is gated by the rolled `frost` event (annual probability 0.18, 4 ticks, no temperature condition), not by `tMinC` (`src/farmbench/engine/agronomy.ts:1250-1254`; `src/farmbench/catalog/data/events/events.json:14-21`; `src/farmbench/engine/events.ts:781-815`).
- The exposure temperature is the regional daily `weather.tMinC`, not field or cellar temperature (`src/farmbench/engine/agronomy.ts:2158`).
- `store_root_crop` can set `clampCondition`/`frostProtection` and defaults to protected for free; `manage_storage` `protect_clamp` charges 1,200 cents; `configure_root_store` cannot set protection (`src/farmbench/tools/registry/storage.ts:2841-2848`, `273-361`, `2386`, `3201-3338`).
- `ROOT_FROST_EXPOSURE` maps to `configure_root_store` in the notice table (`src/farmbench/engine/observe-alerts.ts:3838`), surfaced at `src/farmbench/engine/observe-views.ts:4528`.
- `clampHoldDays` is written and displayed but never consumed; the overrun alert uses 30 (`src/farmbench/tools/registry/storage.ts:2918-2938`, `3043`, `3072`; `src/farmbench/engine/observe.ts:449-471`).
- `rootCellarConditionMultiplier`, the clamp multiplier, structure condition and ventilation all feed the Night decay (`src/farmbench/engine/crop-quality.ts:1435-1464`).
- Cellar readings are unvalidated caller claims within -30..50 C and 0..100% RH, with no cost or weather coupling (`src/farmbench/tools/registry/storage.ts:3257-3260`).
- `frozen: 3` is reachable only by an explicit caller label; nothing in the Night path sets it (`src/farmbench/engine/crop-quality.ts:266-273`, `1443-1446`).
- A regrade needs 10% cumulative loss while one frost night is capped at 5% (`src/farmbench/engine/application-constraints.ts:1941-1950`; `src/farmbench/engine/crop-quality.ts:476`, `525`).
- The frost lot write has no idempotency stamp; notice ids are per year/day/lot and must be unique (`src/farmbench/engine/state/invariants.ts:1297-1300`).
- Settlement prices the regraded lot through one quote chain, and the written-down value caps payable cash (`src/farmbench/engine/markets.ts:852-937`; `src/farmbench/engine/market-sale-paths.ts:474-715`, `683-690`).
- Inventory carry applies only under active supply shocks (`src/farmbench/engine/finance-system.ts:64`, `71-83`).

## Not verified

- No 365-day run, no protected-vs-unprotected counterfactual, no measured frost frequency, lot loss or profit.
- Real-world calibration of the 0.5%-per-degree curve, the 5% cap or the 3x `frozen` multiplier; the source marks the curve provisional.
- Whether any save/load or replay path could ever re-apply a completed Night tick (RC-7 consequence is therefore stated conditionally).

## Evidence summary

The frost writer is genuine and persists a regrade-capable loss, so the old notice-only concern is resolved. The remaining defects are reachability (random event gate), misleading guidance (wrong enabling tool), dead clamp state, label-driven protection with free cellar claims, and a regrade threshold a single event cannot cross. Verdict: Partial.
