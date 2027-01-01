# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree plus a
fixed-seed (`1`) runtime probe.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` | Evidence |
|---|---|---|---|---|---|
| `src/farmbench/engine/apiary-gates.ts#contractBloomSpray` | yes | yes | yes | 3 | source-verified + runtime-probed |
| `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE` | yes | yes | yes | 9 | source-verified + runtime-probed |
| `src/farmbench/engine/bees.ts#pollinationFactor` | yes | yes | yes | 37 | source-verified + runtime-probed |
| `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage` | yes | yes | yes | 3 | source-verified + runtime-probed |
| `src/farmbench/engine/apiary-quality.ts#apiaryStorageQuality` | yes | yes | yes | 12 | source-verified + runtime-probed |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 | source-verified + runtime-probed |

## Source files cited

- `src/farmbench/engine/apiary-booking-fee.ts` — present
- `src/farmbench/engine/apiary-gates.ts` — present
- `src/farmbench/engine/apiary-quality.ts` — present
- `src/farmbench/engine/bees.ts` — present
- `src/farmbench/engine/bees-winter-storage.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/pollination-crops.ts` — present
- `src/farmbench/tools/livestock/registry-apiary-contracts.ts` — present
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts` — present
- `src/farmbench/tools/livestock/registry-livestock-sales.ts` — present
- `src/farmbench/engine/state/invariants-livestock.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/enterprise-economics.md#Apiary quality` | yes |
| `lat.md/compliance-trade.md#Application label checks` | yes |
| `lat.md/crops.md#Planting timing and weather losses` | yes |
| `lat.md/marketing-channels.md#Specialty contracts` | yes |
| `lat.md/tool-catalog.md#Field and animals` | yes |
| `lat.md/livestock.md#Apiary` | yes |
| `lat.md/livestock.md#Shared apiary gates` | yes |
| `lat.md/livestock.md#Pollination booking-fee fallback` | yes |
| `lat.md/tool-plumbing.md#Bees and apiary` | yes |

## Runtime probe evidence (seed `1`)

| Probe | Observation |
|---|---|
| `contractBloomSpray` clean vs sprayed (`WO-SPRAY-1`, day 72 in window 67-85) | `{bloomSpray:false}` vs `{bloomSpray:true, sprayOrderId:'WO-SPRAY-1'}` |
| Settlement, stand **flowering** at day 85 | clean `725700c`; sprayed `544275c` (`feeFactor 0.75`, `beekeeperFeeDockShare 0.25`) |
| Settlement, stand **grain_fill** at day 85 (the real 70% GDD boundary) | clean/sprayed both `725700c`; `feeFactor 1`, `bloomSpray:true`, `beekeeperFeeDockShare 0` |
| Zero-delivery contract (`bloomOverlapDays=0`, renting out) | `settlementKind:'booking'`, `settlementCents:1814` = `round(7257 × 1 × 0.25)` |
| `pollinationFactor` pumpkin, 100 ac | hives 0 → `0.85`; 1 → `0.853`; 100 → `1.15`; 200 → `1.15` |
| Storage, 30 d @ 28 °C / 85% RH | `apiaryStorageQuality` → `processing` (0.4), `lossPct 43.8`; dry → `A` (1.0) |
| Night tick, humid entry | persisted `honeyGrade:'processing'`; dry entry `A` |
| Harvest → `sell_product` | harvest `OK`, lot `HNY-0-150-evening-2`; sale `TRACEABILITY_INCOMPLETE` |
| `settledLotPriceCents` honey grades | A 500, B 450, C 360, processing 200 cents/lb |
| Tampered completed contract | `assertStateInvariants` throws `settled pollination contract ... has invalid settlement` |

## Summary

- Anchors checked: 6
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime evidence class: `runtime-probed` (seed 1, engine/tool level), plus `source-verified`.


---

## Post-implementation verification (2026-12-30)

Commands were run from `/workspace/farmer-bench` with the fixed-seed probe and
targeted test files only (no full suite).

### Runtime probe (`bun run /tmp/probe-report-bloom.ts`, seed `1`)

| Probe | Observation |
|---|---|
| `contractBloomSpray` clean vs `WO-SPRAY-1` (day 72 in window 67–85) | `{bloomSpray:false}` vs `{bloomSpray:true, sprayOrderId:'WO-SPRAY-1', appliedDay:72}` |
| Settlement `flowering` (100 colonies, clean → sprayed) | `725700c` → `544275c`, `feeFactor 0.75`, `beekeeperFeeDockShare 0.25`, `bloomSpray true` |
| Settlement `grain_fill` (100 colonies, clean → sprayed) | `725700c` → `544275c`, same dock |
| Zero-delivery contract (`bloomOverlapDays 0`, 1 colony) | `settlementKind:'booking'`, `settlementCents:1814` = `round(7257 × 0.25)` |
| `pollinationFactor` pumpkin 100 ac | hives 0 → `0.85`; 1 → `0.853`; 100 → `1.15`; 200 → `1.15` |
| `apiaryStorageQuality` dry vs humid (30 d) | `A`/1.0 vs `processing`/0.4 |
| Humid night tick readouts | persisted `honeyGrade:'processing'`; projection `grade:'processing'`/`priceMultiplier 0.4`; `manage_bees grade` `grade:'processing'` |
| Harvest → `sell_product` honey | harvest `OK`, lot carries `origin:{apiaryId:'B-001'}`; sale `OK` at 500 c/lb |
| `settledLotPriceCents` honey grades | A 500, B 450, C 360, processing 200 c/lb |
| Tampered `settlementCents` | invoke invariants throws `settled pollination contract ... has invalid settlement` |

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-beekeeper-pollination-contract.test.ts -t "F-01"` | **pass** (1 pass, 8 expect) |
| `bun test tests/unit/engine/honey-storage-environmental.test.ts tests/unit/runner/apiary-tools.test.ts` | **pass** (24 pass, 0 fail) |
| `bun test tests/unit/runner/apiary-contract-tools.test.ts -t "manage_bees advertises"` | **pass** (1 pass, 3 expect) |
| `bun test tests/unit/animal-fixes-high.test.ts` | **pass** (8 pass, 0 fail) |
| `bunx biome check <7 touched files>` | **pass** (0 errors, 7 pre-existing warnings) |

### Notes

- `docs/reference/tools/apiary.json` is now stale for the `manage_bees`
  description (F-04). It was intentionally not regenerated; `bun run docs:tools`
  refreshes it.
- Pre-existing failures observed in unrelated concurrently edited areas (weather
  seed changes and the new `accept_contract` stand precondition) are outside
  this report's scope and were not modified.
