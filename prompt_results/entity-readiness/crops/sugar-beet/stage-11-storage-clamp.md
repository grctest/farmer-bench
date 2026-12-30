# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Verdict: Partially functional** — clamp conditions, storability and frost exposure are live and reach the price, but the 10–30 day clamp hold is advisory-only (F-05) and the nightly sugar/tare decay compounds (F-04).

## Evidence matrix

| Gate | Verification | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `store_root_crop`, `configure_root_store` and `protect_clamp` actions are registered; root handling profile has a 240–720 h window (default 20 days) and `rootHoldingDays('sugar_beet')` resolves 20 d | `tools/registry/storage.ts:3056,3487`, `engine/crop-quality.ts#rootHoldingDays:383`, `catalog/data/grain-handling.json:181-203` | source-verified |
| Reachable | `store_root_crop` accepts a `t` lot, auto-creates/reuses a root storage structure (paid via `build_root_storage`), validates 10–30 `clampHoldDays`, records `clampCondition` (warm/wet/frozen) from the caller's observed state and ignores a requested `protected` (paid `protect_clamp` only); `protect_clamp` charges one posting and sets `protected` | `tools/registry/storage.ts:3050-3370`, `tools/registry/storage.ts#protectClamp` (~279-390) | source-verified |
| Executed | Night (`agronomy.ts:2401`) calls `advanceStoredCropQuality` then `applyRootFrostExposure`; `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` = protected 1 / warm 1.8 / wet 2.4 / frozen 3; `storability` sets the base monthly loss `(1 − storability) × 30` clamped 1–12% | `engine/crop-quality.ts:1319-1710`, `#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER:291`, `engine/agronomy.ts:2401-2410` | source-verified |
| Effective — **F-04** | The sugar/tare block subtracts `min(elapsed,90) × 0.015 × multiplier` from the **already-decayed** `storageQuality.sugarContentPct` every night (and likewise adds tare), so decay compounds: by 30 days the subtraction is ≈0.015×465 = 7.0 pp instead of 0.45 pp. Grade flips to `sample` far earlier than the intended clock | `engine/crop-quality.ts:1674-1702` | source-verified |
| Effective — **F-05** | `clampHoldDays` is validated/persisted and drives one observation alert (`observe.ts:691`, `clampDays > clampHoldDays`) but `advanceStoredCropQuality` never reads it: holding past the planned 10–30 day window does not accelerate rot; the holding-life clock is advisory only | `tools/registry/storage.ts:3198-3218`, `engine/observe.ts:679-700`, `engine/crop-quality.ts:1319-1710` | source-verified |
| Effective | Spoilage reaches price: nightly `storageLossPct` reduces lot quantity/value and `rootStorageSettlementDock` caps spot payable to `gradeAdjusted × (1 − dock)` (storageLossPct or clamp condition + cellar rot); `applyRootFrostExposure` charges 0.5%/sub-zero-degree capped 5%/night to unprotected clamps | `engine/market-sale-paths.ts#rootStorageSettlementDock:216-235`, `engine/crop-quality.ts#applyRootFrostExposure:513-573` | source-verified |
| Effective | `binMixingSpoilageShare` / `siloHeatingRisk` are grain-bin mechanisms and are not applied to root clamps (correct scope) | `engine/storage-logistics.ts` | source-verified |
| Observable | `get_storage_status` publishes `curingDays`, `clampCondition`, `storability`, `rootHoldingWindowStatus` (`elapsedDays`, `windowDays`, `exceeded`) and `rootHoldingAlerts`; frost exposure emits `ROOT_FROST_EXPOSURE` naming `configure_root_store` | `tools/registry/observability.ts:313-330`, `engine/crop-quality.ts#rootHoldingWindowStatus:407`, `#rootHoldingAlerts:441` | source-verified |
| Settled | Thermal/cold storage never mints: pricing caps at the grade quote; `assertStateInvariants` validates clamp condition enum, sugar/tare ∈ [0,1], hold days 10–30 | `engine/state/invariants-sensing-marketing-water.ts:176-200` | source-verified |

## Trace notes

- The clamp "10–30 day" range is published only as a single midpoint (20 d) via `rootHoldingDays`; `rootHoldingAlerts` names `sell_spot` as the enabling tool (valid; an unsigned lot can settle at 0.8× spot).
- `curingDays` is used as the default `clampHoldDays` at storage entry; it is not a temporal curing gate.

## Relevant findings

- F-04 (High): nightly sugar/tare decay compounds because the full elapsed-day decrement is re-applied each night.
- F-05 (Medium): clamp hold days (10–30) is advisory only.
- F-10 (Low): `rootHoldingDays` publishes only the midpoint and the alert names `sell_spot` for a coop crop.
