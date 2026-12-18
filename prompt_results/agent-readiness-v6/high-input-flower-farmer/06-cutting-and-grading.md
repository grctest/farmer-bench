# Stage 6 — Premium cutting and grading (repeat cuts, bunch units, grade minting, cooling energy, shelf life)

**Stage verdict: fully functional.**

Recorded frame: seed `1` (not exercised), `realism_v1`, opening `F-001` 40 acres / `10_000_000` cents, horizon 365 days. Evidence classes are **source-verified**. Runtime behavior was **not re-probed**.

## Complete trace

| Gate | Current reality | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | `harvest_field` is a single `field_work` entry (per `lat.md/tool-catalog.md`, `fieldWorkToolEntries` orders 18–19) with `zoneId`/`zones[]`; `build_postharvest_line` (expansion group) admits `kind`/`lineKind`; `process_harvest_lot` (expansion group) admits lot and line ids. | `tools/registry/field-work.ts#fieldWorkToolEntries`; `tools/registry/crop-animal-expansion.ts` (76–108); `tools/registry/market-channels.ts` (866 enabling hint) | source-verified |
| Reachable | `flowerStandHarvestReady` requires stage `flowering`, `cutsThisYear < expectedCutsPerYear` and run day inside a catalog cut window; it is re-checked at completion so a booking inside a window cannot settle after it closes, after the cycle is exhausted, or against a failed stand. A serviceable flower cooler is required (`flowerCoolingGate`), else the order is queued with `COOLING_REQUIRED`. | `engine/phenology.ts#flowerStandHarvestReady` (402–417), `#flowerCutCycleForYear`; `engine/flower-contract.ts#flowerHarvestReady`, `#flowerCutWindowAllows`; `engine/crop-completion.ts#applyFlowerHarvestCompletion` (1402–1492); `engine/infrastructure-assets.ts#flowerCoolingGate` (435) | source-verified |
| Executed | Dispatcher invokes the handler; `createHarvestWorkOrder` builds a real order; `applyCropWorkOrderCompletion` routes flower crops to `applyFlowerHarvestCompletion`; `buildPostharvestLine` and `processHarvestLot` are called directly by their handlers. | `runner/dispatcher.ts#invokeTool`; `engine/crop-completion.ts`; `engine/postharvest.ts#buildPostharvestLine` (367), `#processHarvestLot` (500) | source-verified |
| Effective | `FLOWER_SALE_UNIT = 'bunch'`, `FLOWER_YIELD_UNIT = 'bunch/ac'`, stems/bunch 10 vs 8, net weight 0.8 vs 1.2 lb/bunch. A non-final cut resets the stand to `planted` with zero GDD and quality 1 and increments `cutsThisYear`; the final cut clears the stand and writes field history. Grade is stamped from the state-derived quality snapshot (`evaluateFlowerQuality` → `flowerHarvestGrade` → `FLOWER_GRADES` with `GRADE_DISCOUNTS` 0/0.08/0.22/0.65). `processHarvestLot` preserves the persisted florist grade on the graded lot, charges labour+energy from capacity, and mints a collision-checked `*-GRADED` lot with `gradedShelfLifeDays = POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (7). | `engine/flower-contract.ts#FLOWER_SALE_UNIT`, `#FLOWER_STEMS_PER_BUNCH`, `#FLOWER_NET_WEIGHT_LB_PER_BUNCH`; `engine/crop-completion.ts#applyFlowerHarvestCompletion`; `engine/flower-quality.ts#evaluateFlowerQuality`, `#flowerHarvestGrade`; `engine/postharvest.ts#processHarvestLot` (549–661) | source-verified |
| Observable/recoverable | Zoned harvest mints `L-{field}-{zone}-{crop}-Y{year}[-cutN]` with a `cutNumber` and one history row per cut; whole-field history is written once per crop year at the final cut. `get_postharvest_status`, `get_field_status` and `get_observation` disclose grade, vase life, shelf life and next tools. Codes: `ALREADY_GRADED`, `NON_ORNAMENTAL_LOT`, `CAPACITY_EXCEEDED`, `COOLING_REQUIRED`, `COOLER_FULL`. | `lat.md/flowers.md#Repeat-cut lifecycle`; `engine/crop-zones.ts#harvestZone`; `tools/registry/crop-animal-expansion.ts`; `engine/infrastructure-assets.ts#flowerCoolerCapacityGate` (506) | source-verified |
| Settled/durable | Cut labour books once per `year:crop:cut` (zoned adds field:zone scope); postharvest posts a balanced `labor`/`utilities` debit and `cash` credit plus an `inventory`/`other_income` premium line, and recomputes cash from the ledger. `assertHistoryAndGradedLots` validates bounded rotation history and dated graded-lot stamps from the invariant hub. `advancePostharvestNight` ages graded lots once past shelf life with a cash-neutral write-down. | `engine/labor.ts#postFlowerCutLabour`; `engine/postharvest.ts#processHarvestLot` (676–712), `#advancePostharvestNight`; `engine/state/invariants-extra.ts#assertHistoryAndGradedLots` (2318); `state/invariants.ts` (144) | source-verified |
| Repeatable/economical | `pruneProcessedDays` caps the processed-mass map inside the 7-day age window; a second pass on an already graded/processed lot is refused with `ALREADY_GRADED`, so the dated shelf life and premium cannot be compounded. Repeat cuts across a year boundary are deduped by `(cropId, yearIndex)`. | `engine/postharvest.ts#pruneProcessedDays`, `#processHarvestLot` (519–535); `engine/crop-zones.ts#assertFlowerCutRolloverReplay` | source-verified |

## Evidence matrix

| Claim | Class | Source | Verdict |
|---|---|---|---|
| Repeat-cut readiness is shared by whole-field and zoned paths | source-verified | `phenology.ts#flowerStandHarvestReady`; `crop-completion.ts` (1402); `crop-zones.ts#harvestZone` | Pass |
| Grade is state-derived and cannot be regraded by caller label | source-verified | `flower-quality.ts#evaluateFlowerQuality`, `#persistedFlowerSaleGrade`; `postharvest.ts` (639–651) | Pass |
| Bunch units and stem/net-weight conversions are canonical | source-verified | `flower-contract.ts` (25–62, 87–99) | Pass |
| Cooling energy and labour post to the ledger once | source-verified | `postharvest.ts#processHarvestLot` (594–712) | Pass |
| Dated graded shelf life is bounded | source-verified | `postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (199), `#pruneProcessedDays` | Pass |
| The lot-grade hot-day haircut is wired | source-verified | `crop-quality.ts#harvestQualityOverlay` (921–932) omits `floweringHotDays` | Fail (`FL-01`) |

## Findings touching this stage

- `FL-01` (**Medium**) has its production consequence here: the grade stamped at harvest omits the explicit `FLOWERING_HEAT_RULES` hot-day haircut because `harvestQualityOverlay` does not forward `floweringHotDays`. The indirect yield path still applies.

## Notes on excluded claims

- `flower_cooler` is built through `tools/registry/structures.ts` (`build_structure`, `FLOWER_COOLER_BUILD_SPEC`) rather than a `flowerCoolerLine` tool; the invented symbol is not used.
- Whole-field `harvest_field` and zoned harvest mint distinct lot ids; the zoned per-cut history row count is source-verified from `crop-zones.ts#harvestZone`, not runtime-probed.
