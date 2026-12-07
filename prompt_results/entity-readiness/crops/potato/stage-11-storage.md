# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price (potato)

**Stage question:** Is there a real cellar/cure path (not only grain-bin logic), does warm/wet holding accelerate rot, does poor cure push US No.1 toward US No.2/sample, and does spoilage reach the sale price? Is the 10-14 day cure at 13-16 C an actual clock?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_storage` / `store_root_crop`. |
| Reachable | Partial | source-verified | Warm-lifted lot refused with defaults (PT-01). |
| Executed | Pass | source-verified | Storage state written; Night decay runs. |
| Effective | Pass | source-verified | Storability/clamp/rot/cellar multipliers move loss. |
| Observable & recoverable | Pass | source-verified | `rootHoldingWindowStatus`, clamp fields, alerts. |
| Settled & durable | Pass | source-verified | `storageLossPct` monotone; lot dropped at zero. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Root storage tool exists, potato only via root profile | `storage.ts:2209-2340` `store_root_crop`; catalog `grain-handling.json` potato `handling_class: root` | source-verified | confirmed |
| Night decay writer | `crop-quality.ts#advanceStoredCropQuality` called from `agronomy.ts:2139` in the night phase | source-verified | confirmed |
| 30-day ideal loss 1-12% | `crop-quality.ts:1414-1418` `clamp((1-storability)*30, 0.01, 0.12)` | source-verified | confirmed |
| Cellar band multiplier 4-10 C / 90-95% RH | `crop-quality.ts#rootCellarConditionMultiplier` `1146-1181`; consumed `1435-1442` | source-verified | confirmed |
| Cellar rot share 0..60% | `crop-quality.ts#potatoCellarRotSharePct` `1189-1215`; consumed `1421-1434` | source-verified | confirmed |
| Clamp condition multipliers 1/1.8/2.4/3 | `crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` `266-273`; consumed `1443-1446` | source-verified | confirmed |
| Clamp protection order | `crop-quality.ts#protectClampLot`; storage tool `storage.ts:154-207` | source-verified | confirmed |
| Frost exposure at Night | `crop-quality.ts#applyRootFrostExposure`; `agronomy.ts:2146` | source-verified | confirmed |
| Holding-window alerts | `crop-quality.ts#rootHoldingAlerts`; `observe.ts:408` | source-verified | confirmed |
| bin mixing / heating risk apply | `storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk` - used where structures apply | source-verified | confirmed (shared) |
| Spoilage flows to price | loss shrinks quantity/value; grade regrades in place; `settledLotPriceCents` reads persisted grade/value | source-verified | confirmed |
| Cure is a clock | **No** - `curingDays` is only a default for `clampHoldDays` (`storage.ts:2332`) and a displayed field; no elapsed-cure state machine | source-verified | **gap (PT-02)** |
| Default clamp hold valid for warm lift | **No** - curingDays can be 5 or 8 when soil > 20 C, but validator requires 10-30 (`storage.ts:2334-2345`) | source-verified | **gap (PT-01)** |

## End-to-end trace

1. **Tool** - `manage_storage` action `store_root_crop`.
2. **Schema** - lotId, structureId, optional temperatureC/relativeHumidityPct/clampCondition/clampHoldDays.
3. **Handler** - `storage.ts` root branch: validates root crop/unit/quality, writes storage quality.
4. **Engine mutation** - Night `advanceStoredCropQuality` applies loss, regrades, updates `cellarRotPct`; `applyRootFrostExposure` on freezing nights.
5. **Scheduler/Night** - agronomy night pass is the sole writer.
6. **Observation** - storage status exposes sugar/tare/grade/clamp age/frost protection (`observe.ts:420-440`).
7. **Ledger/NAV** - storage cost; inventory value shrinks; NAV follows.
8. **Invariants** - `storageLossPct` monotone, non-negative integer curing days (`invariants-sensing-marketing-water.ts:150-180`).

## Source-verified specifics

- Ideal loss is capped at 0.6 by condition multipliers (`crop-quality.ts:1459-1467`), so a warm, wet, ventilated-off cellar can lose up to 60% of the lot over time.
- Cellar multiplier rises with warmth above 10 C (0.12/C), dryness below 90% RH (0.02/pt), bruise share and rot share, clamped to `[1,3]` (`crop-quality.ts:1152-1180`).
- `rootHoldingDays('potato')` is 11 days, not the catalog 7-14 range (PT-05).
- A lot at zero quantity is dropped from inventory (`crop-quality.ts:1591`), preventing the daily-totals invariant from failing.

## Gaps

- **PT-01 (Medium)** and **PT-02 (Medium)** as above; **PT-05 (Low)** window clamp.
- No probe that a warm cellar visibly lowers sale price.
