# Stage 11 — Storage: clamp, rot by condition, spoilage-to-price

**Result: partially functional.** Gates E R X F O pass; S/P partial. Evidence: source-verified (no runtime probe).
Findings: `SB26-04` (Medium). Prior `SBt-03` resolved and closed.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| 10–30 day clamp window published from the root profile | `grain-handling.json#profiles[sugar_beet].short_term_holding_hours` (240–720 h); `crop-quality.ts#rootHoldingDays` (#361-382) → 20 days; `#sugarBeetStorability` (#547-571) `curingDays` | committed-artifact + source-verified |
| Clamp hold validated 10–30 days at intake | `tools/registry/storage.ts#store_root_crop` (#2939-2961) `INVALID_CLAMP_HOLD_DAYS`; #3067 persists `clampHoldDays` | source-verified |
| Condition multipliers scale rot | `crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (#269-276): protected 1, warm 1.8, wet 2.4, frozen 3; observed condition admitted at `storage.ts#2845-2868`, #3064-3066 | source-verified |
| Frost protection is a paid gate, not a caller flag | `storage.ts#protectClampPaid` (#281-376) calls `crop-quality.ts#protectClampLot` (#2557) with `PROTECT_CLAMP_COST_CENTS` 1,200; `frostProtection: true`/`clampCondition: 'protected'` at intake is ignored and echoed in `ignoredArgs` | source-verified |
| Night degradation of sugar/tare and regrade | `crop-quality.ts#advanceStoredCropQuality` sugar-beet branch (#1579-1612): sugar −0.015×mult/day, tare +0.01×mult/day, `qualityKeep = afterFactor/beforeFactor`, `grade = sugarBeetGradeForMeasuredQuality`; called by `agronomy.ts#2196` | source-verified |
| Frost exposure on unprotected roots | `crop-quality.ts#rootFrostExposureLossPct` (#474), `#applyRootFrostExposure` (#483) called by `agronomy.ts#2203`; clamp `frozen` multiplier | source-verified |
| Spoilage flows into sale price | `settledLotPriceCents` reads persisted `valueCents`/`valueCentsPerUnit`; Night decay scales `valueCents` by `qualityKeep`; roots priced through `sell_spot` (`rootAwareSaleRedirect`) | source-verified |
| Grain-only mechanics gated where inapplicable | `binMixingSpoilageShare` / `siloHeatingRisk` are called in grain/drying paths (`drying.ts#652`, `#1797`, `storage-logistics.ts#1069`), not in the root clamp path | source-verified |
| **Declared hold length is inert** | `clampHoldDays` has no consumer beyond `observe.ts#494-496`; decay/holding status use `rootHoldingDays` (20 d) | source-verified (`SB26-04`) |

## Complete trace

| Element | Current reality |
|---|---|
| Public tool / action + schema | `manage_storage` (`storage.ts#2348`) with `store_root_crop` (#2797) and `protect_clamp` action; `store_grain`, `dry_batch`, `get_storage_status`, `sell_spot`. Closed schemas via `registry.ts#844-905`; `input-schema-fallbacks.json` includes `store_root_crop` args. |
| Registration / availability | Single `manage_storage` entry with action dispatch; `availableToolsForState` (#1054) gates by phase/state; root intake checks catalog root profile + `root_crop` flag (#2877-2899) and root weight unit (#2901-2911). |
| Handler → mutation | `store_root_crop` validates and stamps `storageQuality` (clampCondition, clampHoldDays, ventilation, temp/RH) and assigns a root structure with capacity in `t`/`cwt`; `protectClampPaid` raises storability ≤0.95 and sets `clampCondition: 'protected'` with one ledger debit. |
| Scheduler / Night caller | `agronomy.ts#2196` calls `advanceStoredCropQuality(inventory, clock, structures)` and #2203 `applyRootFrostExposure` each night; `market-system.ts` stamps co-stored grain risk (not root). |
| Persisted state / invariant | `InventoryStorageQualityState` (`state/storage-state.ts#229-236`) fields: `cropId`, `storedDay/YearIndex`, `storability`, `curingDays`, `storageLossPct`, `sugarContentPct`, `tarePct`, `clampCondition`, `clampHoldDays`, `ventilationOn`, `holdingTempC/Rh`; invariants validate clamp enum and finite shares. |
| Observation / alert | `get_storage_status` and field status expose clamp condition, hold days, holding-window alerts (`crop-quality.ts#rootHoldingAlerts`, exposed in `observe.ts#456` and `observe-views-slices.ts`), frost notices with enabling `sell_spot`. |
| Ledger / NAV | Protection posts one `storage` debit / `cash` credit; root intake posts storage costs; Night shrink is cash-neutral and lowers book value; NAV counts inventory at haircut (`scoring.ts#771-803`). |
| Evidence class | source-verified. |

## Assessment (prior SBt-03 closed)

The clamp is a real, catalog-backed clock: 20 days from the published root profile, a
10–30 day intake band, condition-scaled sucrose/tare decay with in-place regrade, paid frost
protection, automatic frost exposure on unprotected lots, and spoilage that lowers the
lot's book value at sale. The remaining gap is not the clock but its declared length:
`clampHoldDays` is stored and displayed yet does not change decay, alerts or price.
