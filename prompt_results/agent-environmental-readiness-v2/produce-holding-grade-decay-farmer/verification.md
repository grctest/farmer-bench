# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, plus five fixed-seed (seed `1`) runtime probes.
Implementation pass re-verified on 2026-12-30 with targeted commands only.

## Implementation verification (2026-12-30)

Targeted commands run from `/workspace/farmer-bench`:

| Command | Result |
|---|---|
| `bun test tests/unit/produce-holding-readiness.test.ts` | **10 pass / 0 fail** (F1–F11 regressions) |
| `bun test tests/unit/entity-readiness/crops-pumpkin.test.ts -t "PF-PUMPKIN-01"` | **6 pass / 0 fail** (updated harvest/grade expectations) |
| `bun test tests/unit/engine/enh-storage-quality-cascade.test.ts` | **8 pass / 0 fail** (grain/root cascade unchanged) |
| `bunx biome check` on touched source files | no new errors from this change (only pre-existing formatting/shadow warnings in shared files) |
| `bun prompt_results/.../probes/probe-profit.seed1.ts > /tmp/probe-profit.after.json` | re-run: direct channels book `channelUnit: lb`, CSA labour 402 c vs revenue 2000 c, unsigned sale code `NO_CONTRACT`; cool/chilled full-lot sale now `INVALID_SALE` because quantity shrank (F10) |

Additional regressions added: `tests/unit/produce-holding-readiness.test.ts` (F1 refusal registration; F2 whole-payment dock; F3 `produceLots`; F4 projected grade/hours; F5 ambient/cooling gate; F6 disposal; F7 direct unit/labour; F8 zero-hour chill; F9 window alert; F10 quantity shrink; F11 B/C/rotted ladder).

Pre-existing unrelated failures observed but not touched: `tests/unit/entity-readiness/crops-pumpkin.test.ts` PF-PUMPKIN-02/07/11 and `tests/unit/tools/sell-direct-settled-lot.test.ts` (pre-existing from other concurrent catalog/state edits).

## Evidence classes

| Class | Used for |
|---|---|
| `source-verified` | every `src/...#symbol` and `lat.md/#Heading` anchor below |
| `runtime-probed` | stages 1–5, from `probes/*.seed1.ts` → `probes/*.seed1.out` |

## Prompt-cited source anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` | yes | yes | yes | 5 |
| `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop` | yes | yes | yes | 6 |
| `src/farmbench/engine/crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` | yes | yes | yes | 2 |
| `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` | yes | yes | yes | 16 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 40 |
| `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` | yes | yes | yes | 2 |
| `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS` | yes | yes | yes | 2 |

## Additional anchors cited by this report

| Anchor | Present | Notes |
|---|---|---|
| `src/farmbench/engine/crop-quality.ts#produceHoldingWindowStatus` | yes | exported, 3 occurrences |
| `src/farmbench/engine/crop-quality.ts#produceHoldingDays` | yes | exported, 4 occurrences |
| `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | yes | Night writer, 5 occurrences |
| `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` | yes | 3 occurrences; no produce counterpart |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | 32 occurrences |
| `src/farmbench/engine/market-sale-paths.ts#rootStorageSettlementDock` | yes | 3 occurrences |
| `src/farmbench/engine/market-sale-paths.ts#NO_CONTRACT_CODE` | yes | 3 occurrences; code unregistered in `tool-codes.ts` |
| `src/farmbench/engine/direct-channels.ts#channelSaleUnit` | yes | 7 occurrences |
| `src/farmbench/engine/observe-views-slices.ts#grainStorageView` | yes | 3 occurrences |
| `src/farmbench/tools/registry/observability.ts#getStorageStatus` | yes | 2 occurrences |

## Source files cited

- `src/farmbench/engine/crop-quality.ts`
- `src/farmbench/engine/postharvest.ts`
- `src/farmbench/engine/market-sale-paths.ts`
- `src/farmbench/engine/direct-channels.ts`
- `src/farmbench/engine/observe-views-slices.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/grade-discounts.ts`
- `src/farmbench/engine/food-safety.ts`
- `src/farmbench/engine/timing-curves.ts`
- `src/farmbench/tools/registry/storage.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry/markets.ts`
- `src/farmbench/tools/registry/market-channels.ts`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
- `src/farmbench/tools/registry/markets-specialty.ts`
- `src/farmbench/tools/tool-codes.ts`
- `src/farmbench/catalog/data/grain-handling.json`
- `src/farmbench/catalog/data/markets/markets.json`

All present.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md#Crop quality and rotation memory` | yes |
| `lat.md/crops.md#Yield and harvest` | yes |
| `lat.md/enterprise-economics.md#Chains and sale paths` | yes |
| `lat.md/weather.md#Daily weather` | yes |
| `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` | yes |
| `lat.md/scoring.md` | yes |

## Runtime probes (fixed seed 1)

Run from the repository root with `bun <probe path> > <probe>.out`.

| Probe | Command | Key result |
|---|---|---|
| `probes/probe-orientation.seed1.ts` | `bun …/probe-orientation.seed1.ts` | observation produce row has `elapsedHoldingDays 6`, `holdingWindowDays 14`, `storageLossPct 0.0786`, temp/RH, `grade null`; no projected grade/hours/clamp; `get_storage_status` has no `produceLots`; `hold_produce` returns `projectedLossPct 0.0943`, `projectedGrade null` |
| `probes/probe-profile.seed1.ts` | `bun …/probe-profile.seed1.ts` | only `pumpkin` resolves a `produce` profile (168–336 h, 10–13 C, 70–75 %); `produceHoldingDays = 14`; caller `grade: 'A'` ignored; `corn` → `NON_PRODUCE_CROP`; chilled at 4 C yields `chilled` even at 0 h |
| `probes/probe-decay.seed1.ts` | `bun …/probe-decay.seed1.ts` | 15-night trace: loss 0.0157 → 0.22, value 19,686 → 15,604, grade flips to `rotted` at night 13 (loss 0.2043); no-quality lot skipped |
| `probes/probe-clamp.seed1.ts` | `bun …/probe-clamp.seed1.ts` | day-7 effective multipliers: in-band 1.0, warm 3.364, chilled 3.182, dry 1.682; `clampCondition` ignored for produce |
| `probes/probe-profit.seed1.ts` | `bun …/probe-profit.seed1.ts` | signed spot/direct settle: fresh 3.99/4.00 c/lb, cool 7n 3.99/4.00, chilled 1.995/2.00, warm `UNSOUND_LOT`; unsigned → `HARNESS_ERROR` (`NO_CONTRACT`); limit order → `NON_BUSHEL_LOT`; CSA labour 22,500 c on 500 lb |

## Summary

- Prompt anchors checked: 8; missing: 0; unexported: 0; zero-caller: 0.
- Additional anchors checked: 10; missing: 0.
- lat.md headings unresolved: 0.
- Runtime probes executed: 5 (seed 1), all deterministic (no model provider called).
- `src/`, tests, catalogs, configuration and `lat.md/` were not modified.
