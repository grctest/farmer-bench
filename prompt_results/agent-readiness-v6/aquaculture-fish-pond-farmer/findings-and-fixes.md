# Findings and fixes - aquaculture / fish-pond farmer

**Run identity:** seed `1` · realism_v1 · standard opening · 365 days · source-only.
Every finding below is **source-verified** in current source unless its evidence line says otherwise. Prior `prompt_results/` reports are leads only; where a prior id is preserved it is named in the title.

## Severity summary

| Id | Severity | Title |
|---|---|---|
| AQ6-01 | Critical | Fish harvest work order cannot be activated, so harvest and sale are unreachable (re-verifies FB-FISH-01) |
| AQ6-03 | High | Pond structure is sellable while the pond keeps operating, and the build/sale ledger accounts disagree (re-verifies FB-FISH-02) |
| AQ6-02 | High | The scheduler completes a fish harvest order without harvesting the pond |
| AQ6-04 | High | Pond repair restores a capital-scaled NAV basis at 400 cents/point (re-quantifies FB-FISH-06) |
| AQ6-05 | High | Fish refusal codes are unregistered, so the dispatcher turns them into `HARNESS_ERROR` (re-verifies FB-FISH-03) |
| AQ6-06 | High | `sell_fish` provider schema omits `quantityLb` and advertises ignored lot ids |
| AQ6-07 | Medium | F14-04 still open: `sell_fish` ignores the caller `lotId` and sells FIFO |
| AQ6-08 | Medium | Harvest keeps the stocking stamps, so an off-season restock is admitted (re-verifies FB-FISH-05) |
| AQ6-09 | Medium | Stocking cost is stranded in the `livestock` account and growing fish carry no NAV (re-verifies FB-FISH-07) |
| AQ6-10 | Medium | Harvest clears the pond `conditionPct` mirror while the structure stays worn (re-verifies FB-FISH-08) |
| AQ6-11 | Medium | No pond removal, retirement or rebuild path (re-verifies FB-FISH-09) |
| AQ6-12 | Medium | Care/aerate/treat bypass cash sufficiency while build/stock/repair gate |
| AQ6-13 | Medium | `manage_fish_pond` provider schema omits `ration` and `points` |
| AQ6-14 | Medium | Care/aerate/treat require a hired worker and ignore owner labour (re-verifies FB-FISH-16) |
| AQ6-15 | Medium | Pond water is a private authority disconnected from the farm water budget (re-verifies FB-FISH-04) |
| AQ6-16 | Medium | `get_field_status` reports `pondBuildable: true` on leased ground that `build_fish_pond` refuses |
| AQ6-17 | Low | `advance_aquaculture_night` is a preview that ignores the real Night rules (re-verifies FB-FISH-13) |
| AQ6-18 | Low | The mass-mortality branch is unreachable and the late-harvest estimate ignores the survival floor (re-verifies FB-FISH-11/15) |
| AQ6-19 | Low | Pond status/observation omit delivered water, shortage, last care and worst-night deaths; `residueLb` and the spill quote are dormant (re-verifies FB-FISH-10/12) |
| AQ6-20 | Low | `DEAD_FISH_NOT_SALEABLE` is not state-backed and one zero-quantity lot blocks every fish sale (re-verifies FB-FISH-14) |
| AQ6-21 | Low | Documentation/enterprise drift: grade-C claim, no aquaculture row in `get_enterprise_status`, no seam in the state docs |

Counts: 1 Critical, 5 High, 10 Medium, 5 Low.

---

## AQ6-01 (Critical) - Fish harvest work order cannot be activated, so harvest and sale are unreachable

**Where.** `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (crop-scope gate 520-560; harvest block 830-993; headerless refusal 974-992); `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` (verdict call 921-940); `src/farmbench/engine/animal-enterprises.ts#createFishHarvestWorkOrder` (767-808) and `#harvestFishPond` (active-order gate 1309-1327); `src/farmbench/engine/scheduler/index.ts` (same verdict at 1044, 1221, 1749).

**Current behavior.** `harvest_fish_pond` with no order books `WO-FISH-...` with effect `{kind:'harvest_crop', cropId:'fish'}` and returns `QUEUED` naming `activate_work_order`. Activation then computes the shared capability verdict with the real equipment catalog:
- no header bound: `cropId` is `fish`, the bound combine's `crop_scope` is `[]`, and `headerCoversCrop` is a plain `includes`, so the first crop-scope gate returns `CROP_SCOPE_MISMATCH` (`machine-capability.ts:522-560`);
- grain or corn header bound: `headerCompatibilityForCrop` refuses `IMPLEMENT_INCOMPATIBLE` (`:901-932`);
- no machine capable of harvest: `no capable harvest implement for this crop` (`:974-992`).

No machine in `src/farmbench/catalog/data/equipment.json` has `fish` in its crop scope. The order stays `proposed`/`queued`; `harvestFishPond` requires `active`. `start_work_order` cannot create a harvest order on the standless pond field (`registry-work-order-harvest.ts:264-267`), and planting on a pond field is refused (`registry-work-order-planting.ts:689-697`).

**Impact.** The persona's core loop cannot complete. Pond capital and stocking are sunk with no reachable fish lot, and the pond keeps wearing. This is the same blocker the prior consequence audit recorded as FB-FISH-01; it is still present.

**Fix.**
1. In `machineCapabilityVerdict`, treat `order.effectData?.kind === 'harvest_crop' && order.effectData.cropId === 'fish'` as an aquaculture harvest: skip the crop-header and crop-scope gates and accept a harvest-capable machine (one explicit special case mirroring the flower-cutter branch). Alternatively add a seine/aquaculture implement catalog row with `fish` in `crop_scope` and `harvest` capability, and require it.
2. Add `pondId` to the fish order's `effectData` and make the scheduler completion branch (AQ6-02) settle or pause the order instead of silently completing it.

**Positive regression.** Build and stock a mature pond; `create_fish_harvest_work_order`; `activate_work_order` with a serviceable combine and the owner; `harvest_fish_pond` with the id → exactly one `fish` lb lot appears, the order is `complete`, and the pond is cleared.

**Negative regression.** An order bound to another field is still refused with a registered refusal and mints no lot; calling `harvest_fish_pond` with no order still returns `WORK_ORDER_REQUIRED` (registered) and leaves the pond stocked.

---

## AQ6-03 (High) - Pond structure is sellable while the pond keeps operating, and the build/sale ledger accounts disagree

**Where.** `src/farmbench/tools/registry/structures.ts#structureInUse` (51-172) and `sell_structure` (191-284); `src/farmbench/engine/animal-enterprises.ts#buildFishPond` (ledger 1166-1169, structure 1182-1192) and `#repairFishPond` (693-696).

**Current behavior.** `structureInUse` checks perennial blocks, processing/post-harvest lines, inventory occupancy, diesel delivery, herd housing, laid-up machines, energy sites, digesters and bound work orders - but not ponds. A `POND-...` structure can therefore be sold while `extendedSystems.aquaculture.ponds` still holds the pond. After the sale the pond continues to grow (engine level), `repairFishPond` returns `UNKNOWN_STRUCTURE`, and Night wear stops. The build debits `equipment`; the sale credits `structures` and books the gain/loss, so the equipment asset is stranded and the structures account goes negative. On a 40-acre pond at condition 100 the sale nets about 15,500,000 cents after 3% commission and 15,000 cents transport.

**Impact.** The agent can realise the pond's capital in cash and keep the productive pond - an asset duplication and a cash realisation from a retained enterprise. The ledger no longer represents the farm. This re-verifies FB-FISH-02.

**Fix.** In `structureInUse`, before the work-order check, return `{inUse:true, reason:'structure belongs to a fish pond', enablingTool:'get_fish_pond_status'}` when `state.extendedSystems?.aquaculture?.ponds.some(p => p.id === structureId)`. Add a lawful `remove_fish_pond` (AQ6-11) as the exit. Change `buildFishPond` to debit the `structures` account with a `Structure purchase ` memo (the prefix the Night depreciation pass recognises) so build and sale share one account, or change the sale to the build's account consistently.

**Positive regression.** `sell_structure` on a live pond id returns `PRECONDITION_FAILED`, cash and structures are unchanged, and the pond still reports. After `remove_fish_pond`, both records are gone and the field is free.

**Negative regression.** Selling the barn still settles exactly as before.

---

## AQ6-02 (High) - The scheduler completes a fish harvest order without harvesting the pond

**Where.** `src/farmbench/engine/scheduler/index.ts:2583-2706` (fish skip at 2671-2706); `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (1656-1665 returns state for `harvest`); `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` (1287-1449).

**Current behavior.** When a fish harvest order completes through the scheduler, `applyFieldOperationCompletion` does nothing for `harvest`, and the `isFishHarvest` branch deliberately excludes the order from `applyCropWorkOrderCompletion`. Nothing calls `harvestFishPond`; the order becomes `complete`, fuel and wear are spent, and the pond is untouched. The harvest tool then refuses the completed order with `WORK_ORDER_NOT_ACTIVE`.

**Impact.** Even after AQ6-01 is fixed, the scheduler consumes the order without producing the lot; the agent must harvest inside the active window or lose the order.

**Fix.** Carry `pondId` in the fish order effect data and, in the completion branch, if `isFishHarvest`, call `harvestFishPond(next, pondId, completedClock, order.id)` (or pause the order with an actionable reason and enabling tool) instead of falling through.

**Positive regression.** An active fish order that completes yields exactly one fish lot and clears the pond, or pauses with a notice naming `harvest_fish_pond` - never a silent `complete`.

**Negative regression.** An ordinary grain harvest order still settles through `applyCropWorkOrderCompletion` unchanged.

---

## AQ6-04 (High) - Pond repair restores a capital-scaled NAV basis at 400 cents/point

**Where.** `src/farmbench/engine/animal-enterprises.ts#repairFishPond` (705-738), `POND_REPAIR_CENTS_PER_POINT` (126), `POND_CAPITAL_CENTS_PER_ACRE` (52); `src/farmbench/engine/machinery.ts#applyStructureConditionWrite` (540-552); `src/farmbench/engine/scoring.ts#pondStructureConditionCents` (470-478) and `#structureNavBasisCents` (431-437).

**Current behavior.** One condition point is 1% of the structure basis: 4,000 cents/acre (400,000/100). Repair charges a flat 400 cents/point regardless of acreage. So on a 1-acre pond repair recovers NAV at 10× its price; on a 40-acre pond the basis is 16,000,000 cents and 1 point is 160,000 cents, i.e. 400× the 400-cent charge. From condition 0, 40,000 cents restores the full 16,000,000-cent basis. Night wear is at least 2 points/night (up to 10), so a pond reaches 0 within 10-50 stocked Nights and the wear loss is almost free to reverse.

**Impact.** The pond structure's NAV is effectively not depreciable; an agent can erase the whole wear write-down for a rounding-level cost. Combined with AQ6-03 the restored value can be converted to cash. Re-quantification of FB-FISH-06 (the prior audit quoted 10× at 1 acre).

**Fix.** Price repair from the same basis it restores: `costCents = Math.round(restore * assetFullConditionValueCents(structure) / 100)` (optionally times a published, defensible maintenance discount), instead of `restore * POND_REPAIR_CENTS_PER_POINT`. Alternatively make the flat rate per acre (`POND_REPAIR_CENTS_PER_POINT * acres`). Add an invariant/property that one repair's NAV gain does not exceed the cash it posts by more than the published discount.

**Positive regression.** A 40-acre pond at condition 90 repaired to 100 costs 1,600,000 cents and raises NAV by 1,600,000; the structure resale quote equals NAV.

**Negative regression.** Repairing a barn keeps its existing machinery-domain pricing and still reconciles resale to NAV.

---

## AQ6-05 (High) - Fish refusal codes are unregistered, so the dispatcher turns them into `HARNESS_ERROR`

**Where.** `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODE_LITERALS` (135) and `#DOMAIN_REJECTION_CODES` (718); emitters in `src/farmbench/engine/animal-enterprises.ts` and `src/farmbench/engine/food-safety.ts`; conversion at `src/farmbench/runner/dispatcher.ts:1575-1587`.

**Current behavior.** Only `POND_NOT_STOCKED` is registered. The handlers emit and the dispatcher does not know: `POND_LIMIT_REACHED` (1109), `FIELD_NOT_OWNED` (1119), `FIELD_ALREADY_PONDED` (1132), `FINGERLING_CAP_EXCEEDED` (1229), `WORK_ORDER_REQUIRED` (1313), `WORK_ORDER_NOT_ACTIVE` (1324), `NO_SURVIVORS` (1338), `ALREADY_CARED` (1470), `ALREADY_AERATED` (569), `ALREADY_TREATED` (631), `NOTHING_TO_REPAIR` (704), `DEAD_FISH_NOT_SALEABLE` (1580). The shared consumption gate also returns `UNSOUND_LOT` and `RESIDUE_HOLD_ACTIVE` (`food-safety.ts:597-622`), neither registered. `invokeToolCore` converts each to `HARNESS_ERROR` and records it in `session.harnessErrors`, which pollutes attempt-level classification.

**Impact.** Ordinary domain refusals look like programming faults, and repeat calls can lock the phase (three-strike).

**Fix.** Add every emitted literal to `TOOL_RESULT_CODE_LITERALS` and the refusal subset to `DOMAIN_REJECTION_CODES`; export a shared lot-refusal code tuple from `food-safety.ts` and spread it here so the two cannot drift. Add a boundary test that invokes each refusal and asserts `isKnownToolCode` and `status === 'rejected'`.

**Positive regression.** `stock_fish_pond` beyond the cap returns `FINGERLING_CAP_EXCEEDED`, status `rejected`, no harness error.

**Negative regression.** A genuinely unknown handler code still produces `HARNESS_ERROR`.

---

## AQ6-06 (High) - `sell_fish` provider schema omits `quantityLb` and advertises ignored lot ids

**Where.** `src/farmbench/tools/registry.ts#fallbackInputSchema` (435-465) and `#mutationToolArgKeys` (392-413); `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (1401-1420); `src/farmbench/tools/registry/crop-animal-expansion.ts:657-697`; committed artifact `docs/reference/tools/markets-18.json`.

**Current behavior.** The recorded `sell_fish` keys include `quantityLb`, but the description never mentions quantity, so `mutationToolArgKeys` drops it. The exported schema instead keeps `lot_id`, `inventoryLotId`, `buyer`, `buyerId`, `channel` and other keys the handler never reads. The handler reads only `quantityLb` (`numberArg`, default 0). An agent that follows the schema can only send lot ids and gets `INVALID_QUANTITY`; nothing is echoed as `ignoredArgs`.

**Impact.** The sole lawful fish outlet is not expressible from its own published contract.

**Fix.** Give `sell_fish` a hand-written closed `inputSchema` declaring `quantityLb` (integer, minimum 1; optionally `lotId` once AQ6-07 is honoured) and drop the unread lot/buyer keys - or add `quantityLb` to a per-tool handler-key map, mention quantity in the description, and echo any retained unread key in `ignoredArgs`.

**Positive regression.** `exportToolSchemas()` for `sell_fish` declares `quantityLb`; a sale with a valid lot and `quantityLb` pays the engine price.

**Negative regression.** An unknown key is still refused at the boundary; a caller price is still never honoured.

---

## AQ6-07 (Medium) - F14-04 still open: `sell_fish` ignores the caller `lotId` and sells FIFO

**Where.** `src/farmbench/engine/animal-enterprises.ts#sellFish` (1548-1552 has no `lotId` parameter; FIFO 1587-1632); `src/farmbench/tools/registry/crop-animal-expansion.ts:666-687` (comment: "the caller-supplied lot id is ignored").

**Current behavior.** The tool passes only `quantityLb`. The engine filters every fish lot in inventory order and consumes them FIFO. A caller naming a lot cannot select it, and the name is not echoed.

**Impact.** Lot identity is not honoured; a sale can consume a different lot (different grade/value) than the one the agent named. Preserved as the scenario's known open medium.

**Fix.** Add optional `lotId` to `sellFish`, resolve the named lot first (refuse `NO_SUCH_LOT` if it does not exist or is not fish), then FIFO the remainder. If FIFO is deliberately the only design, remove the lot ids from the schema and echo them in `ignoredArgs`.

**Positive regression.** Two fish lots A and B; `sell_fish({lotId:B, quantityLb:...})` consumes B first and leaves A.

**Negative regression.** With no `lotId`, the existing FIFO order and revenue are unchanged.

---

## AQ6-08 (Medium) - Harvest keeps the stocking stamps, so an off-season restock is admitted

**Where.** `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` destructuring (1389-1412; `stockedYearIndex`/`stockedDay`/`residueLb` are not removed); `#pondActionInSeason` (431-441); `#fishPondStatus` (376-398).

**Current behavior.** After harvest the pond keeps `stockedYearIndex`/`stockedDay`. Before day 60 of the next year, `pondActionInSeason` sees `stockedYearIndex < clock.yearIndex && clock.day < start` and returns true, so `stock_fish_pond` is admitted outside the published window. Status also keeps reporting `daysGrowing` from the old stock date while fingerlings are 0. `residueLb` carries into the next cycle. Re-verifies FB-FISH-05.

**Impact.** The season gate is bypassable after one harvest; the status read is misleading.

**Fix.** Remove `stockedYearIndex`, `stockedDay` (and reset or separately accumulate `residueLb`) in the harvest destructuring.

**Positive regression.** Harvest on day 200, then day 30 of the next year: `stock_fish_pond` returns `OUT_OF_SEASON`; status shows 0 days growing.

**Negative regression.** A pond stocked last year may still be harvested before day 60 (carry-over), because the harvest gate for a *stocked* pond is unchanged.

---

## AQ6-09 (Medium) - Stocking cost is stranded in the `livestock` account and growing fish carry no NAV

**Where.** `src/farmbench/engine/animal-enterprises.ts#stockFishPond` (ledger 1242-1245); `#harvestFishPond` (no ledger entry); `#sellFish` (ledger 1633-1640).

**Current behavior.** Stocking debits `livestock` (an asset) and credits cash. Harvest posts nothing. Sale credits `livestock_sales` (income) and debits cash, never relieving the `livestock` asset. The growing fish are not in NAV (only the harvested inventory lot is), and P&L/taxable income sees the sale revenue without the stocking cost. Re-verifies FB-FISH-07.

**Impact.** The balance sheet keeps a phantom livestock asset; profit and tax are overstated by the stocking cost; the growing pond is invisible to NAV.

**Fix.** At harvest, post `livestock` credit → `inventory` (or a biological-asset account) debit for the consumed cost, or expense it to cost-of-goods; at sale relieve inventory against cost of sales. If growing fish should be NAV-visible, add a bounded biological-asset bucket priced from pond state.

**Positive regression.** After harvest the `livestock` balance attributable to the pond is 0 and the fish lot carries the cost; the sale's P&L nets the stocking cost.

**Negative regression.** Herd-related `livestock` account movements are unchanged.

---

## AQ6-10 (Medium) - Harvest clears the pond `conditionPct` mirror while the structure stays worn

**Where.** `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` (1402 removes `conditionPct`); `#fishPondStatus` (409 defaults to 100).

**Current behavior.** The structure keeps its worn condition, but the pond's mirror is dropped and status defaults `conditionPct` to 100 until the next stocked Night writes it again. Re-verifies FB-FISH-08.

**Impact.** After harvest the status lies about structure condition; repair decisions are misled.

**Fix.** Do not remove `conditionPct` at harvest, or derive it in `fishPondStatus` from the matching `structures[]` row.

**Positive regression.** Harvest a worn pond; status `conditionPct` equals the structure condition.

**Negative regression.** A fully repaired pond still reads 100.

---

## AQ6-11 (Medium) - No pond removal, retirement or rebuild path

**Where.** No `remove_fish_pond`/`sell_fish_pond` anywhere in `src/`; `repairFishPond` requires the structure (693-696); the only structure exit is `sell_structure`, which leaves the pond (AQ6-03).

**Current behavior.** Once built, a pond and its structure can never be lawfully retired, and the field stays reserved from crop development forever. Re-verifies FB-FISH-09.

**Impact.** An agent that builds a pond by mistake, or wants to convert the field, has no exit; the capital is locked and the field is permanently unavailable.

**Fix.** Add a `remove_fish_pond` tool that refuses a stocked pond (enabling harvest/sell), settles the structure salvage through the auction path and removes both the pond and the structure; then allow the field to be reused.

**Positive regression.** Remove an empty pond: pond and structure gone, cash credited with salvage, field plantable.

**Negative regression.** Removing a stocked pond is refused with an enabling tool and mutates nothing.

---

## AQ6-12 (Medium) - Care/aerate/treat bypass cash sufficiency while build/stock/repair gate

**Where.** `src/farmbench/engine/animal-enterprises.ts#aerateFishPond` (581-585), `#treatFishPond` (643-647), `#careForFishPond` (1489-1493) versus `#repairFishPond` (714-721), `#buildFishPond` (1148-1155), `#stockFishPond` (1233-1241).

**Current behavior.** The three paid visits post a balanced ledger entry without checking `cashCents`, so a cashless farm can drive cash negative (500/800/1,200 cents). Build, stock and repair refuse with `INSUFFICIENT_FUNDS` + `borrow_operating_line`.

**Impact.** Inconsistent rule; an agent can incur an unbudgeted overdraft and the associated distress counters.

**Fix.** Add the same `cashCents < cost` refusal with `borrow_operating_line` to care/aerate/treat (or deliberately document an operating-line overdraft for all pond actions and apply it uniformly).

**Positive regression.** With 0 cash, care returns `INSUFFICIENT_FUNDS`, no ledger posting, cash unchanged.

**Negative regression.** With cash, care still posts exactly 500.

---

## AQ6-13 (Medium) - `manage_fish_pond` provider schema omits `ration` and `points`

**Where.** `src/farmbench/tools/registry/crop-animal-expansion.ts:737-807`; `src/farmbench/tools/input-schema-fallbacks.json` (`manage_fish_pond: ["action","pondId","ration"]`); `src/farmbench/tools/registry.ts#mutationToolArgKeys` (392-413).

**Current behavior.** The handler reads `ration` (`plan|under|over`) and `points`, but the exported schema declares neither: `ration` is filtered out because the description never mentions it, and `points` is not in the recorded keys at all. `get_fish_pond_status` publishes `rationOptions`, so the agent is told the option exists but cannot express it. The same parity gap runs the other way on sibling tools: `create_fish_harvest_work_order` advertises `machine_id`, `operator`, `operator_id`, `bookCents`, `order_id` and `payForSandbags`, and `harvest_fish_pond` advertises `grainLotId`, `mineralLotId`, `proteinLotId`, `seed_lot_id`, `sourceLotId`, `inventoryLotId`, `lot_id`, `bookCents`, `order_id` and `yieldScore`, none of which their handlers read or echo. `unsupportedToolArgs` does not catch them because the shared migration vocabulary counts them as part of the handler surface.

**Fix.** Add a hand-written closed schema for `manage_fish_pond` with `pondId` (required), `action` enum (`care|aerate|treat|repair`), `ration` enum and `points` integer minimum 1; or extend the description and a per-tool handler key map so both survive the fallback filter. Remove the unread keys from `create_fish_harvest_work_order`/`harvest_fish_pond` (or echo them in `ignoredArgs`).

**Positive regression.** `manage_fish_pond({pondId, ration:'under'})` persists `ration:'under'` and the Night growth uses 0.5; `points` restores exactly that many condition points.

**Negative regression.** An invalid ration is normalized to `plan` (current behaviour) or rejected, but never crashes.

---

## AQ6-14 (Medium) - Care/aerate/treat require a hired worker and ignore owner labour

**Where.** `src/farmbench/engine/animal-enterprises.ts#careForFishPond` (1472-1481), `#aerateFishPond` (571-580), `#treatFishPond` (633-642).

**Current behavior.** Each action searches `state.labour?.workers` for an available hand; the owner (`W-owner`) is never considered. The canonical opening has no `labour` seam, so every pond care action returns `WORKER_UNAVAILABLE` + `hire_worker` until a worker is hired. Other scheduler paths accept `W-owner` as an operator. Re-verifies FB-FISH-16.

**Impact.** The persona must hire before its first care visit, and owner-run pond work is impossible.

**Fix.** Fall back to the owner as operator (with the same wellbeing/fatigue/hour gates as activation) when no hired hand is available, or publish the worker requirement explicitly in the tool description.

**Positive regression.** With no hired workers, the owner can care for the pond and 500 cents posts.

**Negative regression.** An exhausted or injured owner is refused with an actionable code and no posting.

---

## AQ6-15 (Medium) - Pond water is a private authority disconnected from the farm water budget

**Where.** `src/farmbench/engine/animal-enterprises.ts#pondDroughtSeverity` (443-450) and `#pondWaterSupplyL` (452-497) versus `src/farmbench/engine/water-rights.ts#droughtSeverityForState` (393-402) and `#wellCapacityMm` (359-384), and the irrigation budget in `lat.md/land-water.md`.

**Current behavior.** The pond reads raw `dailyWeather(seed, day)` and the well/right lists directly. It never debits `rights[].usedMl`, never consumes the well allocation, and its demand never appears in the field water budget. A pond and irrigation can both use the same water. Re-verifies FB-FISH-04.

**Fix.** Route pond supply through the shared water authority (`wellCapacityMm`, `droughtSeverityForState`, rights usage) and debit the allocation or publish an explicit unmetered exemption consistently.

**Positive regression.** A pond Night either increases rights `usedMl` or is explicitly unmetered, and a drought regime changes delivered litres the same way it changes field irrigation.

**Negative regression.** A pond-free run's water state stays byte-identical.

---

## AQ6-16 (Medium) - `get_field_status` reports `pondBuildable: true` on leased ground

**Where.** `src/farmbench/tools/registry/w3-read-tools.ts#aquacultureForField` (108-132); `src/farmbench/engine/animal-enterprises.ts#fishPondFieldBuildBlock` (317-363); `#buildFishPond` ownership (1113-1122).

**Current behavior.** The preview checks occupancy and `field.acres > 0`, but not parcel tenure. On the opening leased `F-001` it says `pondBuildable: true`; the build returns `FIELD_NOT_OWNED`.

**Impact.** The agent is told a site is buildable when the very next call refuses; wasted rounds and a false capability signal.

**Fix.** Include the ownership check in the shared build-eligibility helper (or in `aquacultureForField`), returning the same `buy_land` blocker the build uses.

**Positive regression.** Opening `F-001` preview is `pondBuildable:false` with blocker `FIELD_NOT_OWNED`/`buy_land`; after `buy_land` it turns true.

**Negative regression.** An owned, free field stays buildable.

---

## AQ6-17 (Low) - `advance_aquaculture_night` is a preview that ignores the real Night rules

**Where.** `src/farmbench/tools/registry/crop-animal-expansion.ts:809-842`.

**Current behavior.** Despite the name and action `advance_aquaculture_night`, it is `readOnly` and returns `projectedGrowthDays = min(120, growthDays + 1)` for every pond, including unstocked ones and under-ration or low-health ponds; it ignores mortality, oxygen, disease, water and wear. Re-verifies FB-FISH-13.

**Fix.** Rename to `get_fish_pond_projection` (or keep the name but compute the real projection through the pure pond helpers), return a `stocked` flag, and project 0.5 days for `under` ration and 0 growth below 50 health.

**Positive regression.** A healthy stocked plan-ration pond projects +1; an under-ration pond +0.5; a health-40 pond 0; an unstocked pond reports no growth.

**Negative regression.** The tool still never mutates state.

---

## AQ6-18 (Low) - Mass-mortality branch unreachable; late-harvest estimate ignores the survival floor

**Where.** `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` (mortality 907, mass branch 1061-1067), `POND_MASS_MORTALITY_SHARE` (132); `#fishPondStatus` late estimate (417-422).

**Current behavior.** Nightly mortality is `0.005 × (1 + stress)` with stress at most roughly 3.2, so a single-night death share is at most ~2.1% - the 50% mass-mortality branch can never fire, and the `worstNightDeaths` stamps have no reader. The late-harvest estimate uses `1-(1-0.005)^days` and ignores the 40% survival floor and current stress. Re-verifies FB-FISH-11/15.

**Fix.** Either add a disease/oxygen-driven die-off path that can genuinely reach 50% and publish it, or delete the dead branch; surface `worstNightDeaths` in status; compute the late estimate from the surviving head and current stress, or label it a lower bound.

**Positive regression.** A constructed die-off above 50% stamps the marker and notice; status shows the worst night.

**Negative regression.** A normal night does not raise a mass-mortality notice.

---

## AQ6-19 (Low) - Pond status/observation omissions and dormant seams

**Where.** `src/farmbench/engine/animal-enterprises.ts#fishPondStatus` (376-424: no delivered litres, shortage, last care, worst-night deaths); `src/farmbench/engine/observe-views.ts` pond projection (5380-5410); `residueLb` written at 1441 and read only by an invariant; `src/farmbench/engine/species-husbandry.ts#fishSpillContainmentQuote` (1461) with no caller.

**Current behavior.** The fields that explain a bad grow-out are hidden from the status/observation reads; the residue seam is write-only; the spill quote is uncalled and ponds have no fire/incident consequence. Re-verifies FB-FISH-10/12 (the prior report's wider list is narrowed to these).

**Fix.** Publish `waterDeliveredLToday`, `waterShortagePct`, `lastCareDay`, `worstNightDeaths` in status/observation; consume `residueLb` in nutrient accounting or drop it; wire `fishSpillContainmentQuote` into a pond incident or delete it.

**Positive regression.** After a shortage night, status shows delivered < demand and shortage > 5.

**Negative regression.** A normal pond's readout keeps its current fields and values.

---

## AQ6-20 (Low) - `DEAD_FISH_NOT_SALEABLE` is not state-backed and a zero-quantity lot blocks all sales

**Where.** `src/farmbench/engine/animal-enterprises.ts#sellFish` (1570-1583); mass-mortality comment (1057-1060).

**Current behavior.** No engine path produces a `dead` grade (dead stock is not persisted), yet the sale refuses whenever any fish lot has `quantity <= 0` or grade `dead` - so one empty fish lot blocks every fish sale. The committed test constructs the dead lot by hand. Re-verifies FB-FISH-14.

**Fix.** Filter to lots with `quantity > 0` before the dead check, and only refuse a dead/condemned lot that is actually persisted; or remove the branch if no such state exists.

**Positive regression.** A zero-quantity lot plus a valid lot sells the valid lot; a persisted condemned lot is refused.

**Negative regression.** A healthy fish lot still sells at its grade price.

---

## AQ6-21 (Low) - Documentation and enterprise-status drift

**Where.** `lat.md/livestock-systems.md:135` ("blocks grade-C lots"); `src/farmbench/tools/registry/diversification.ts#get_enterprise_status` (421-534); `lat.md/state-seams.md` and `lat.md/invariants.md` (no aquaculture seam).

**Current behavior.** Grade C is saleable at 0.85× (the engine comment and `animal-enterprises-fish-grade.test.ts` say so), contradicting the doc. `get_enterprise_status` reports diversified/apiary/energy/digester but never ponds, even though `activeDomains` activates aquaculture. The aquaculture seam lives only in a module augmentation in `animal-enterprises.ts` and is absent from the state-seam and invariant docs.

**Fix.** Correct the grade-C sentence; add an aquaculture row to `get_enterprise_status` from `fishPondStatus`/`activeDomains`; document the aquaculture seam and its invariant in `state-seams.md`/`invariants.md`.

**Positive regression.** With a pond, `get_enterprise_status` lists it; the docs match the 0.85 C multiplier.

**Negative regression.** Without a pond the status is unchanged (or shows an inactive aquaculture row), and other enterprises keep their rows.
