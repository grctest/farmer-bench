# Verification

Re-verified on 2026-12-30 against the current `src/` and `lat.md/` tree, with
fixed-seed dispatcher probes (`--seed 1` and `--seed 2`).

## Source symbol anchors and live callers

| Anchor | Exported | Live-caller chain |
|---|---|---|
| `value-added-processing.ts#PROCESSING_LINES` | yes | `buildProcessingLine`, `processValueAddedBatch`, `get_value_added_status`, `valueAddedObservation` |
| `value-added-processing.ts#finishedGoodPriceCentsPerKg` | yes | `markets.ts#sellFinishedGoodLot` (185), `markets.ts#sell_product` (1387), `market-channels.ts#sell_direct` (548), `value-added-processing.ts` status (259), `observe-alerts.ts` (2758), `observe-views.ts` (1637) |
| `value-added-processing.ts#isProcessingLineId` | yes | `build_processing_line` (line 100), `finishedGoodPriceCentsPerKg` (215), invariants-extra (1046) |
| `value-added-processing.ts#processValueAddedBatch` | yes | `process_value_added_batch` tool (line 145) |
| `value-added-processing.ts#advanceProcessingNight` | yes | `labor-system.ts` Night driver (line 565) |
| `value-added-processing.ts#gradedLotSaleGate` | yes | `markets.ts` (202, 228), `market-channels.ts` (893), `community.ts` (418), `settlement-guard.ts` (74), `gradedLotSettlementBlock` (537) |
| `value-added-processing.ts#finishedGoodSaleGate` | yes | `markets.ts` (201, 255), `market-channels.ts` (916), `markets-specialty.ts` (1007), `community.ts` (432), `market-system.ts` (1793) |
| `value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE` | yes | `advanceProcessingNight` write-down (1310), `get_value_added_status` (247), `valueAddedObservation` (2716) |
| `value-added-processing.ts#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` | yes | `processValueAddedBatch` (1107), observation line catalog (2812) |
| `food-safety.ts#FinishedGoodSaleBlock` | yes | type returned by `finishedGoodSaleBlock`, consumed by `w3-read-tools.ts` (466) |
| `food-safety.ts#finishedGoodSaleBlock` | yes | `w3-read-tools.ts#get_food_safety_status` (466) only — sale paths use `finishedGoodSaleGate` instead |
| `food-safety.ts#traceabilityComplete` | yes | `finishedGoodSaleGate` (685), `w3-read-tools.ts` (456), `registry-livestock-sales.ts` (851), `food-safety-residue-lab.ts` (280), `quotes.ts` (678) |
| `tools/registry/markets.ts#sellFinishedGoodLot` | **no** | private helper; called from `sell_product` (1393) |
| `market-sale-paths.ts#settledLotPriceCents` | yes | `markets-tool-sell-spot.ts` (652), `market-channels.ts` (1305), `markets.ts` (1267), `markets-specialty.ts` (1395), `logistics.ts` (1886), `animal-enterprises.ts` (1710), `flower-enterprise.ts` (575) |
| `market-sale-paths.ts#qualityAdjustedPriceCents` | yes | `markets.ts#sellFinishedGoodLot` (223), `settledLotPriceCents` (714) |
| `engine/markets.ts#IGNORED_SALE_PRICE_ARGS` | yes | `markets-tool-sell-spot.ts` (101), `markets.ts` (1359, 1405), `market-channels.ts` (987), `advanced-systems.ts` (1140), `input-schema-fallbacks.ts` (942) |
| `engine/observe.ts#buildObservation` | yes | `observe.ts` (6606 valueAdded block), observation tool entry, dispatcher |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/flowers.md` | yes |
| `lat.md/marketing-channels.md#Marketing channels` | yes |
| `lat.md/crops.md#Crops and soil#Yield and harvest` | yes |
| `lat.md/compliance-trade.md#Compliance and trade integrity#Food safety` | yes |
| `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` | yes |
| `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` | yes |

## Fixed-seed dispatcher probes

| Probe | Seed | Observed |
|---|---|---|
| `probes/flower-probe.ts` honest | 1 | build 1,800,000 c; process 76,929 c; sell 280,426 c @ 4200 c/kg; cash −1,596,503; NAV +73,497; standing 50→52 |
| `probes/flower-probe.ts` honest | 2 | identical values |
| `probes/flower-probe.ts` forged | 1/2 | same revenue; `ignoredArgs` lists the forged price keys |
| `probes/flower-probe.ts` cull | 1/2 | `QUALITY_REFUSED` + 200-bunch disposal (5,000 c) |
| `probes/flower-probe.ts` expired | 1/2 | `EXPIRED_PRODUCT`; batch spoiled; value written down |
| `probes/flower-probe2.ts` grade ladder | 1 | florist_a 4200; florist_c 3276 |
| `probes/flower-probe2.ts` sell_direct | 1 | `UNIT_MISMATCH` on florist_direct/direct_local/direct_csa |
| `probes/flower-probe2.ts` expired window | 1 | `EXPIRED_PRODUCT`; food-safety `saleBlock: null`; dispose `PRECONDITION_FAILED` |
| `probes/flower-probe3.ts` held source | 1 | `HARNESS_ERROR` (unregistered `RESIDUE_HOLD_ACTIVE`) |
| `probes/flower-probe4.ts` unsound source | 1 | `UNSOUND_LOT` |
| 12 × `advance_one_day` real clock | 1/2 | batch spoiled; lot 81,532 c; sale `EXPIRED_PRODUCT`; food-safety `saleBlock: null`; dispose `OK` (identical flower outcomes on both seeds) |

## Summary

- Anchors checked: 17; missing symbols: 0; unexported anchor: 1 (`sellFinishedGoodLot`)
- Sale-path gates without a live caller: `finishedGoodSaleBlock` only read by
  `get_food_safety_status`, not by settlement (F-03)
- Unregistered result code: `RESIDUE_HOLD_ACTIVE` (F-02)
- Wrong enabling tool: `valueAddedAlerts` → `sell_direct` (F-01)

## Post-implementation verification (2026-12-31)

Commands actually run after the F-01/F-03/F-05 fixes and the new regression
tests, all against the current tree:

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-flower-bouquet-value-added.test.ts` | 4 pass, 0 fail (21 expect calls) |
| `bun test tests/unit/agent-sales-readiness-v2-value-added.test.ts` | 6 pass, 0 fail |
| `bun test tests/unit/engine/v3-finance-wiring.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/agent-sales-readiness-v2-florist-direct.test.ts` | 5 pass, 0 fail |
| `bun test tests/unit/flowers.test.ts` | 6 pass, 0 fail |
| `SEED=1 bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe2.ts` | `sell_direct` now `OK` on `florist_direct` (4,578 c/kg), `direct_local` (4,410), `direct_csa` (4,662), `saleUnit: "kg"`; expired-window readout `saleBlock: "EXPIRED_PRODUCT"` + `enablingTool: "dispose_expired_finished_good"`; `disposeCode: "OK"` (206,929 c written off, 2,500 c cost) |
| `SEED=1 bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe.ts` | unchanged honest/forged/cull/expired results; settled 280,426 c @ 4,200 c/kg; cull `QUALITY_REFUSED`; expired `EXPIRED_PRODUCT` |
| `SEED=1 bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe3.ts` | held source → `RESIDUE_HOLD_ACTIVE` (domain code, no longer `HARNESS_ERROR`) |
| `SEED=1 bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe4.ts` | unsound source → `UNSOUND_LOT` |
| `bunx biome check <touched files>` | 0 errors, 11 pre-existing warnings |

Files changed in the fix:

- `src/farmbench/engine/observe-alerts.ts` — pending-expiry alert now
  `enablingTool: 'sell_product'` with finished-good wording.
- `src/farmbench/tools/registry/market-channels.ts` — `sell_direct` exempts
  `processed_*` finished goods from the ornamental non-flower guard.
- `src/farmbench/engine/market-sale-paths.ts` — `bushelOnlyLotBlock` returns
  `null` for `processed_*` kg goods.
- `src/farmbench/tools/registry/w3-read-tools.ts` — `get_food_safety_status`
  derives finished-good `saleBlock`/`enablingTool` from `finishedGoodSaleGate`.
- `src/farmbench/tools/registry/markets.ts` — `sellFinishedGoodLot` exported.
- `tests/unit/agent-sales-readiness-v2-flower-bouquet-value-added.test.ts` — new
  regression coverage.

Not re-run: a full 365-day loop (operational instruction caps probes at a small
number of ticks); the 12-day real-clock and fixed-seed probes above cover the
shelf-life/settlement clock.


