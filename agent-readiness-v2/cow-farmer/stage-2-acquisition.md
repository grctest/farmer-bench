# Stage 2 — Acquisition

## Intended behavior (design docs)

`lat.md/livestock.md#Herds` describes herd state and `HERD_HOUSING_CAPS`; `lat.md/machinery-labor.md#Inputs and upkeep` covers `order_input`, input pricing and `mix_tmr`; `lat.md/crops.md#Forage enterprise` says `manage_forage` cuts/bales hay into inventory lots the ration paths consume; `lat.md/livestock-systems.md#Housing and grazing` covers `checkHousingCapacity`, paddock rest and stocking density; `lat.md/tool-catalog.md#Field and animals` says livestock mutation tools are advertised once a herd exists.

## What works now

- `buy_livestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:624-786`) accepts `species|speciesId`, `head|headCount`, `housing:'confined'|'range'`, `counterpartyId`; enforces `HERD_CAPACITY_CAPS` (`:665-675`), cash (`:683-689`), posts a ledger entry, appends a movement and seeds a genetics record. Seed-1 probe bought 20 dairy cows (`H-002`, 4,000,000c), 10 feedlot and 6 beef cows successfully.
- `buy_machine` with `financed:true` books an `equipment_loan` without debiting cash; probe bought a `milking_parlor` for 9,000,000c with `delivered:false, availableDay:29` and opening cash intact. `fullConditionValueCents` now anchors resale/repair (v1 machinery NAV exploit fixed).
- `order_input` (`registry/inputs.ts`) schedules delivery of `hay` (18c/kg base) and lands an ordinary kg lot. Probe: 200,000 kg ordered, lot `L-PO-000009` delivered by day 3. Note a 250,000 kg order combined with 35 head left no working cash and the delivery did not materialize — working capital is a real constraint.
- `manage_forage` / `manage_pasture cut` mint hay/silage lots consumable by the feed path (`engine/forage.ts`, `engine/crop-operations.ts`); Wave A fixed forage curing on owner-only night ticks (`engine/labor-system.ts#runNightDomainPasses`).
- The advertised fallback schemas now expose the keys these handlers require (`src/farmbench/tools/input-schema-fallbacks.ts:24-152`); seed-1 `manage_livestock feed/water` calls using `inventoryLotId`/`quantityKg`/`quantityL` passed closed-schema validation. (F2/F9 FIXED)

## What is broken / missing now

1. **Legacy argument aliases still mislead.** `TOOL_ARG_ALIASES` (`src/farmbench/tools/registry-types.ts:196-217`) maps `lot_id -> lotId`, not `inventoryLotId`, and has no `quantity -> quantityKg/quantityL`. An agent reusing v1's naive keys still fails; only the corrected schema names work. Residual of F2.
2. **`mix_tmr` keys not fully advertised.** The common key set covers `lotId`/`productId`/`quantity`, but `components`, `grainLotId`, `proteinLotId`, `mineralLotId`, `rationId`, `transitionDays` are not in `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:24-142`) even though `registry/inputs.ts#mixTmr` reads them. (F9 residual)
3. **`order_input` ignores `product_id`.** The handler reads `product`/`item` (`registry/inputs.ts`); `product_id` is advertised but inert. (F9 residual)
4. **No housing-capacity gate on purchase.** `buyLivestock` compares head only against species caps (`registry-livestock-sales.ts:665-675`); `checkHousingCapacity` is never called.
5. **Parlor lead time cosmetic at the milk gate.** An undelivered machine (`delivered:false`, `availableDay:29`) satisfies `collectLivestock` (`registry-livestock.ts:492-497`); probe collected milk on day 3. (L1)
6. **Robot milker unreachable for dairy-only.** `automation-assets.ts:67-76` sets `robotic_milker.minScale = 60` above the 40-head dairy cap. (L2)
7. **Financing is undocumented as a lever.** No `get_profit_levers` entry or tool description mentions `financed:true`, though it is the only way to keep working capital for a parlor dairy.

## Exact fixes

- Add action-aware aliases in `registry-types.ts#normalizeToolArgKeys` (`lot_id -> inventoryLotId`, `quantity -> quantityKg` for feed / `quantityL` for water), or read `lotId`/`quantity` as fallbacks in `registry-livestock.ts#feedLivestock`/`#waterLivestock`.
- Extend `COMMON_TOOL_ARG_KEYS` (or hand-written `mix_tmr` schema) with `components`, `grainLotId`, `proteinLotId`, `mineralLotId`, `rationId`, `transitionDays`, `counterpartyId`, `financed`; accept `productId`/`product_id` in `registry/inputs.ts` via `stringArgAny`.
- Call `checkHousingCapacity` with the chosen housing before transferring cash in `buyLivestock`.
- In `registry-livestock.ts:492-497` require `machine.delivered === true` and `availableDay <= clock ordinal`.
- Lower `robotic_milker.minScale` to <= 40 (or document `buy_machine(milking_parlor)` as the reachable path) and add a financed-parlor lever.
