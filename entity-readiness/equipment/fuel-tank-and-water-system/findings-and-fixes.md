# Findings and fixes — fuel tank / well water system

Severity key: **Critical** = core-loop blocker, state corruption, harness crash or money mint. **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap. **Medium** = partial mechanic, hidden state or material agent friction. **Low** = localized schema/document/helper drift.

All findings are `source-verified` unless marked otherwise. No runtime probe was executed; no runtime success is claimed.

## Critical

### FTW-02 — Caller-priced water repair, free water fill and free thaw let an agent mint condition and litres
`tools/livestock/registry-livestock.ts#waterLivestock:1013-1301`. `waterAction:'repair'` takes `costCents` from the caller (default 25000, no bounds) and unconditionally sets `water_system.condition = 100` (`:1203-1241`); `waterAction:'test'` takes `feeCents` and `tMinC` from the caller (`:1034,1055-1058`); `waterAction:'treat'` takes `costCents` (`:1114`); `waterAction:'thaw'` sets `frozenFraction:0, heated:true` for `1800 × hours` with no validation of `hours` (`:1148-1150`); default `fill` adds arbitrary `quantityL` to `herd.waterReserveL` with no ledger posting and no draw from the water system (`:1243-1262`). The scripted reference driver uses the caller-priced repair (`runner/scripted.ts#waterScriptedHerd:187-191`). The state-derived `repair_structure` cost (`resaleValueCents × gain / 100`, `machinery-repair.ts:340-343`) is bypassed: repairing water from condition 70 to 100 should cost ~150000¢ but can cost 1¢.
**Fix**: in `waterLivestock`, remove caller `costCents`/`feeCents`/`tMinC`; derive cost from `structure.resaleValueCents × gain/100` as `repair_structure` does, derive `tMinC` from `weatherForRunDay`/`dailyWeather` with the run seed, reject `hours <= 0`, and debit a real inventory/well seam on `fill` (or refuse fill when the structure condition is 0). Route `waterAction:'repair'` to `repairStructure` logic instead of writing condition directly.
**Positive regression**: call repair with no price override; condition rises to 100 and exactly the state-derived cost posts to `repairs`/`cash`. **Negative regression**: call repair with `costCents:1`, thaw with `hours:0`, test with `tMinC:20` in winter — all rejected or priced from state, cash/condition/litres unchanged apart from the legitimate state-derived charge.

## High

### FTW-01 — `buildObservation.fuel` reads nonexistent state fields; low-reserve count is always every machine
`engine/observe.ts#buildObservation:127-145` reads `machine.fuelL`, `machine.reserveL`, `state.yardDieselL`. No such fields exist (`source-verified` grep: only `MachineState.fuelTankL`/`fuelCapacityL` and inventory diesel lots). The published `fuel.yardDieselL` is always 0, every machine's `fuelL`/`reserveL` is 0, and `lowReserveCount` equals the whole fleet because `0 <= 0`. `get_machinery_status` (`tools/registry/machinery.ts:260-275`) has correct data but is a separate tool.
**Fix**: replace the block with `lowFuelReserveObservation(machine)` (`engine/machinery.ts:889-905`) for `fuelL`/`reserveL`/`usableL`/`lowReserve`, sum `inventory.filter(productId==='diesel').quantity` for `yardDieselL`, and add the live diesel quote from `dieselQuoteCentsPerL`.
**Positive regression**: after one `refuel`, `Observation.fuel.yardDieselL` equals the consumed lot quantity and the refuelled machine shows `fuelL > reserveL`. **Negative regression**: drain a machine to 5 L; `lowReserveCount` increments by exactly one and `FUEL_RESERVE_LOW` appears.

### FTW-03 — No `waterSystemStatus`; a failed water system does not stop stock water in simulation
The named `engine/water.ts#waterSystemStatus` does not exist. The only reader of `water_system.condition` is the watering tool handler (`tools/livestock/registry-livestock.ts#waterLivestock:1016-1032`); no engine tick reads the structure (`source-verified` grep). `herdHasTickReserves` (`livestock-tick.ts:321-333`) checks only `herd.waterReserveL`. A structure at condition 0 still lets the herd drink from an already-filled reserve.
**Fix**: add `waterSystemStatus(state)` in `engine/water.ts` (or `water-operations.ts`) returning `{supplyL, condition, freezeFraction, heaterEffective, failed}` from `state.structures`, `herd.waterReserveL`, `state.extendedSystems.waterOps`, and weather; call it from both the tool gate and `advanceHerdForTick` so a failed system zeroes usable supply and produces a `WATER_SYSTEM_FAILED` notice naming `repair_structure`.
**Positive regression**: set condition 0, run a night tick; herd thirst flags fire and watering tool returns `PREREQUISITE`. **Negative regression**: repair via `repair_structure`, run the same tick; no thirst flags and the gate passes.

### FTW-04 — Winter freeze refusal is not live in the default `standard` herd path
`waterFreezeFraction` (`engine/livestock-reserves.ts:100-109`) is computed and stored on `herd.waterQuality.frozenFraction` (`livestock-tick.ts:237-245`), but `herdHasTickReserves` (`livestock-tick.ts:321-333`) compares raw `waterReserveL` only. The frozen discount is applied only when `livestockDetail !== 'herd'` (`engine/livestock.ts:524-535`), i.e. realism cohort/individual, not the leaderboard default. `manage_water_ops#checkStockWater` records exposure but changes nothing (`water-operations.ts:252-280`).
**Fix**: in `herdHasTickReserves` and the `livestockDetail==='herd'` branch, compute `usableWaterL = (herd.waterReserveL ?? 0) * (1 - frozenFraction)` using `waterFreezeFraction(tMinC, heated)` from the same tick weather; emit a `STOCK_WATER_FROZEN` notice when usable water falls below need.
**Positive regression**: standard run, −10 °C, unheated trough, reserve below need/0.75 → thirst notice and health penalty. **Negative regression**: same seed with `heatedTroughs` containing the herd → `frozenFraction = 0`, no thirst penalty.

### FTW-05 — Advertised 120¢/L base is not the live diesel quote (catalog is 118¢/L)
`engine/machinery.ts#dieselQuoteCentsPerL:843-874` uses `catalogProduct.base_price.amount_cents` when present. `catalog/data/products/fuel.json:9` publishes 118; the dispatcher supplies catalog to handlers (`runner/dispatcher.ts:1367-1373`), so `refuel` quotes 118 plus a corn macro coupling (`:862-873`) and supply-shock multiplier (`:851-860`). `DIESEL_PRICE_CENTS_PER_L = 120` (`engine/fuel-pricing.ts:10`) is only the fallback used when no catalog product is passed.
**Fix**: reconcile the catalog row to 120¢/L (or publish the macro-adjusted live quote to the agent and correct the design docs). Add a `get_diesel_quote` read tool projecting `dieselQuoteCentsPerL` and the tier schedule so the agent can plan from truth.
**Positive regression**: `refuel` with no shocks and flat corn reports 120¢/L base. **Negative regression**: a catalog edit to 118 changes the live quote without touching engine constants, proving catalog authority.

### FTW-06 — Opening structure resale amounts are double-discounted in sale and NAV
`scenario.ts#STRUCTURES:86-100` stores `resaleValueCents: 300000` at condition 80 and `500000` at condition 70 with no `fullResaleValueCents` (`:500`). Both `structures.ts#structureSaleGrossCents:46-55` and `scoring.ts#structureNavBasisCents:259/#structureWriteDownCents:268-281` treat that value as the full-condition basis and apply the condition haircut again → 240000 and 350000 realized/NAV, not the advertised 300000/500000.
**Fix**: stamp `fullResaleValueCents` at build time in `scenario.ts` (e.g. `resaleValueCents / (condition/100)` = 375000 and ~714286) and keep `resaleValueCents` as the current-condition value; ensure `structureSaleGrossCents` and `structureNavBasisCents` then agree with the advertised figures. Regenerate golden/reference artifacts.
**Positive regression**: sell the opening tank at condition 80 → gross 300000 before commission; NAV structure bucket credits 300000. **Negative regression**: storm damage to condition 40 halves both sale gross and NAV write-down exactly once.

### FTW-07 — `protect_flood_assets` is free and instantaneous
`tools/registry/infrastructure.ts#protect_flood_assets:540-566` takes a CSV of ids and calls `protectAssetsFromFlood` (`infrastructure-assets.ts:432-460`), which stamps `floodProtected`/`floodSafe` with no cash, labour, parts or lead-time gate, and no requirement that a flood be forecast. Flood damage is then skipped entirely (`applyFloodAssetExposure:495-497`).
**Fix**: add a published per-asset sandbagging/mobilization cost and a day delay (schedule protection for the next morning via `state.scheduled`), require an active/forecast flood notice, and post the cost to `repairs`/`cash`.
**Positive regression**: protect a tank the evening before a flood; cost posts, stamp active next morning, flood night causes no damage. **Negative regression**: attempt protection with no flood forecast or insufficient cash → rejection and unchanged assets/cash.

### FTW-11 — The 2000 L `fuel_tank` utility is not the entity that stores or burns diesel
`YARD_TANK_CAPACITY_L = 2000` (`machinery.ts:813`) is checked only against inventory diesel lots plus pending deliveries (`machinery-logistics.ts#yardDieselLitres:479`, `orderYardFuel:624`, `:343-356`). `machineFuelBurnL` (`:971-995`) merely returns a number; the debit is to each **machine's** `fuelTankL` (`machinery-system.ts:192-258`). Neither `fuel_tank.capacity` nor `.condition` is read by any fuel path, and `assertStateInvariants` has no diesel-capacity check (`invariants.ts:89`; `assertStorageAssignments:370-435` sees no `storageStructureId` on diesel lots).
**Fix**: either bind the opening diesel lot to `storageStructureId: 'fuel_tank'` and route `yardDieselLitres`/`consumeDiesel`/delivery receipt through that structure (enforcing `capacity` and a structure-level reserve invariant), or rename the constant/structure so the advertised entity matches the implemented inventory seam.
**Positive regression**: attempt a 2500 L order with 1000 L on hand → `TANK_CAPACITY`, structure condition/capacity visible in the rejection. **Negative regression**: dispose `fuel_tank` → no further yard refuel or delivery can be scheduled.

## Medium

### FTW-08 — `transportCents` is caller-controlled on `sell_structure`
`tools/registry/structures.ts:113` passes `numberArg(input,'transportCents',0)` into `auctionSettlement`, so an agent can shrink its own proceeds arbitrarily; the live sale bypasses `resaleValueAtCondition`/`auctionRealisedGrossCents` entirely.
**Fix**: derive transport from a published per-distance catalog rate and the structure's field/site, and echo any caller value in `ignoredArgs`.
**Positive regression**: sale with no override uses catalog freight; **negative**: `transportCents: 999999999` ignored, proceeds unchanged.

### FTW-09 — Structure repair has no delay and drops flood protection on partial repair
`repair_structure` (`machinery-repair.ts:300-394`) restores condition synchronously; unlike `repair_machine` there is no `readyTick`/downtime. `:366-368` drops `floodProtected` whenever `repairedCondition < 100`, and `applyStructureWeatherDamage` also sets `floodProtected:false` on every damaged structure (`infrastructure-assets.ts:401`). Storm damage is cleared only at 100 (`machinery-repair.ts:361-365`).
**Fix**: preserve `floodProtected` (and `stormDamagePct`) until explicitly cleared or fully repaired; add `readyTick`/parts hours via `readyTickAfterDays` and complete via `completeReadyRepairs`.
**Positive regression**: partial repair of a flood-protected tank keeps the flag intact. **Negative regression**: second repair in the same tick at full condition returns `STRUCTURE_AT_FULL_CONDITION` with no cash movement.

### FTW-10 — Water sub-action schema drift and caller-supplied test temperature
`waterAction` is absent from the closed fallback schema for `manage_livestock`/`manage_water` (`input-schema-fallbacks.json`: keys include `mode` but not `waterAction`; `nitratePpm`/`salinityPpt` also absent). The handler accepts `mode` as an alias (`registry-livestock.ts:1014-1015`), so capability survives, but discovery friction remains. `waterAction:'test'` also accepts caller `tMinC` (`:1058`), which is overwritten by the tick but published as an unsafe/safe lab result.
**Fix**: add `waterAction`, `nitratePpm`, `salinityPpt` to `TOOL_ARG_KEYS_BY_NAME` for both tools; ignore caller `tMinC` in favour of `dailyWeather(seed, day)` and echo it in `ignoredArgs`.
**Positive regression**: native tool caller sends `waterAction:'thaw'` and receives a valid result. **Negative regression**: `tMinC:25` on a −10 °C day is ignored; `frozenFraction` reflects weather.

### FTW-12 — A next-morning delivery ordered on day 365 is outside the 365-day horizon
`nextMorning` (`machinery-logistics.ts:497-503`) returns `{dueYearIndex: yearIndex+1, dueDay:1}` for day 365; `deliverDueFuel` runs only while the run advances. A single 365-day run terminates before the second-year morning, leaving prepaid cash in `prepaid_expenses` and no diesel lot.
**Fix**: either reject orders whose due ordinal exceeds the session horizon with `LIMIT_REACHED` and refund (reverse the posting), or allow a bounded year-2 tick solely to settle already-paid deliveries.
**Positive regression**: day 100 order arrives day 101 and posts the inventory lot once. **Negative regression**: day 365 order is rejected with a specific code; cash and `prepaid_expenses` unchanged.

### FTW-13 — `checkStockWater` is advisory-only
`water-operations.ts#checkStockWater:252-280` writes a `troughChecks` record and returns `costCents: 0`; it never changes herd refusal or supply. It is discoverable as `manage_water_ops mode:'check_stock_water'`.
**Fix**: make the record drive a real decision — set a `stockWaterClearUntil` stamp on the herd used by `herdHasTickReserves`, or charge the ice-breaking labour it describes and emit a specific alert when `frozenFraction >= 0.5`.
**Positive regression**: failing check on a frozen trough produces a thirst notice. **Negative regression**: no check and no heater on the same seed still produces the freeze consequence (proving the check is not decorative).

### FTW-14 — Structure wear leaves resale/NAV stale once a full basis exists
`structuresWearNight` (`finance/household-night.ts:13-28`) decrements `condition` by 0.5 every 30 days without recomputing `resaleValueCents` or `fullResaleValueCents`. After a storm sets `fullResaleValueCents`, `scoring.ts#structureWriteDownCents:275-278` uses only `resale - full`, so NAV ignores subsequent wear while `sell_structure` (which multiplies the full basis by current condition) keeps falling.
**Fix**: route wear through a `withRecomputedStructureResale` helper that rewrites `resaleValueCents = fullResaleValueCents × condition / 100` in the same write, and make `structureWriteDownCents` derive from current condition only.
**Positive regression**: 12 monthly wears reduce sale gross and NAV by the same amount. **Negative regression**: no wear path changes condition without changing `resaleValueCents`.

## Low

### FTW-15 — No acquisition path; fractional litres and undisposed fuel on structure sale
There is no `buy_structure`/`build_structure` tool for either utility (they are only seeded at `scenario.ts:60-100,500`), so the advertised "acquisition debits cash and owner hours once" is not implemented. `machineFuelBurnL` returns 2-decimal litres (`machinery.ts:989-994`) rather than integers, and `sell_structure` removes only the structure while diesel inventory lots remain (`structures.ts:164-166`).
**Fix**: add a priced `build_structure` with a duplicate-id guard and owner-hour booking; quantize burn to whole litres; on utility disposal transfer or debit the remaining diesel/water inventory explicitly.
**Positive regression**: building a second tank debits cash/hours once and fails `DUPLICATE_ID` on repeat. **Negative regression**: selling the tank with 500 L on hand cannot leave the agent refuelling from a disposed structure.

### FTW-16 — Prompt symbol paths drift and the fuel-tier profitability evidence is a proxy
Named symbols absent/relocated: `engine/water.ts#waterSystemStatus` (absent), `engine/machinery-logistics.ts#scheduleFuelDelivery` (lives in `tools/registry/`), `engine/fuel-pricing.ts#dieselQuoteCentsPerL` (lives in `engine/machinery.ts`), `repairStructureToolEntries` (actually `repairToolEntries`). The v6 fuel-tier counterfactual prices a static diesel-lot `valueCents` transform (`runner/lifecycle-drivers-environmental.ts:1453-1465`) and is explicitly labelled a proxy (`lat.md/v6-remediation.md:17`); it does not prove the live `refuel` tool's tier changes profit.
**Fix**: correct the design-doc symbol paths; replace the proxy lane with a dispatcher-driven careful/control pair that uses `refuel` with 500 L vs 100 L and asserts a cash delta.
**Positive regression**: the paired lane pays 2% less on the 500 L arm through the live tool. **Negative regression**: removing the tier constants fails the lane.
