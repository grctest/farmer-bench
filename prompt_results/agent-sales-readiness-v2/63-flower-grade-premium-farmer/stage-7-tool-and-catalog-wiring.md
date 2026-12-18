# Stage 7 - Tool and catalog wiring

- Status: **dead/missing** for the dedicated cull outlet; **partial** for the sale-tool schemas (F63-03, F63-09).
- Fixed seed: `--seed 1` (probes draw no RNG).
- Observed ledger delta: `flower_cull` on a cull lot returns `UNSOUND_LOT` with **cash +0** and the lot untouched (100 bunches left). Sending the same lot to `florist_direct` disposes it: **cash -2,500c**, 100 bunches removed, `disposal: true`.
- Source symbols inspected: `catalog/data/markets/markets.json` channels (`florist_direct`, `flower_cull`), `direct-channels.ts#channelAcceptsGrade` (58-68), `#isCullChannel` (71-75), `#channelSaleUnit` (37-42), `food-safety.ts#UNSOUND_LOT_GRADES` (530-539), `#lotGradeHoldQuarantineBlock` (590-625), `#lotConsumptionBlock` (892), `market-channels.ts#sell_direct` consumption gate (895-921), `registry.ts#mutationToolArgKeys` (392-413), `#fallbackInputSchema` (435-465), `storage.ts#holdFlowers` (1758-1866), `value-added-processing.ts` flower input aliases (157-229).

## Probe command

Cull channel vs florist channel:

```sh
cd /workspace/farmer-bench && bun -e "$(cat <<'PROBE'
import { loadCatalogBundle } from './src/farmbench/catalog/loader.ts';
import { buildStartingState } from './src/farmbench/engine/scenario.ts';
import { buildFlowerCoolerStructure } from './src/farmbench/engine/infrastructure-assets.ts';
import { marketChannelsToolEntries } from './src/farmbench/tools/registry/market-channels.ts';
const catalog = await loadCatalogBundle();
const invoke = (name, state, args) => marketChannelsToolEntries.find((c) => c.tool.name === name).tool.invoke(state, args, { catalog });
const state = buildFlowerCoolerStructure(buildStartingState(catalog), { clock: buildStartingState(catalog).clock });
const lot = { id: 'FL-K', productId: 'cut_flowers', quantity: 100, unit: 'bunch', grade: 'cull', valueCents: 11375 };
const s = { ...state, inventory: [...state.inventory, lot] };
const cash0 = s.finance.cashCents;
const cull = invoke('sell_direct', s, { channel: 'flower_cull', crop: 'cut_flowers', quantity: 10, lotId: 'FL-K' });
console.log('flower_cull:', JSON.stringify({ code: cull.code, data: cull.data, cashMoved: cull.state.finance.cashCents - cash0, lotLeft: cull.state.inventory.find((l) => l.id === 'FL-K')?.quantity }));
const fl = invoke('sell_direct', s, { channel: 'florist_direct', crop: 'cut_flowers', quantity: 10, lotId: 'FL-K' });
console.log('florist_direct:', JSON.stringify({ code: fl.code, data: fl.data, cashDelta: fl.state.finance.cashCents - cash0, lotLeft: fl.state.inventory.find((l) => l.id === 'FL-K')?.quantity }));
PROBE
)"
```

Observed: `flower_cull: {"code":"UNSOUND_LOT","data":{"channel":"flower_cull",...,"enablingTool":"sample_lot","payableCents":0,"disposalCostCents":2500},"cashMoved":0,"lotLeft":100}`; `florist_direct: {"code":"OK","data":{"disposedBunches":100,"costCents":2500,"disposal":true,...},"cashDelta":-2500,"lotLeft":0}`.

Provider schema probe:

```sh
cd /workspace/farmer-bench && bun -e "
import { TOOL_REGISTRY } from './src/farmbench/tools/registry.ts';
for (const name of ['sell_direct','settle_florist_demand']) { const t = TOOL_REGISTRY.find((x) => x.name === name); console.log(name, Object.keys(t.inputSchema.properties ?? {}).join(',')); }
"
```

Observed: `sell_direct` advertises `action,channel,channelCapLb,costCents,deliveryDay,deliveryDays,delivery_slot,enforceDelivery,inputProductId,limit,outputProductId,payForSandbags,premiumChannel,priceCentsPerBu,price_basis,product,product_id,spotCheck,verb,dry_run` - no `crop`, `quantity`, `qty` or `lotId`; `settle_florist_demand` advertises `action,allowCapacityRegression,animal_unit_capacity,capacityBuPerHour,incorporated_within_24h_same_date,priceCentsPerBu,price_basis,seed_lot_id,unsoldLb,verb,dry_run` - no `cropId` or `quantity`.

## What works

- `markets.json` carries the channel truth: `florist_direct` (18% premium, 2,400 bunches/day, morning slot, 2 labour minutes/bunch, accepts `florist_a/b/c`) and `flower_cull` (900 bunches/day, afternoon, accepts `cull` only).
- `channelSaleUnit` resolves a bunch for both flower crops, and `sell_direct`/`get_market_channels` share the `channel:crop:unit` capacity counter, so a bunch sale cannot be counted as bushel capacity.
- `hold_flowers` is a real `manage_storage` action: it refuses without a serviceable cooler (`COOLING_REQUIRED`), enforces cooler capacity (`COOLER_FULL`), writes the cooler setpoints onto `storageQuality`, and echoes caller temperature/grade/price keys as `ignoredArgs`.
- Value-added flower lines (bouquet, wreath, dried-flower) accept flower inputs and stamp a persisted flower grade on the finished good.

## What is broken for an AI agent

- **The dedicated cull buyer cannot buy culls.** `channelAcceptsGrade(flower_cull, 'cull')` is true (the unit test asserts exactly this), but `sell_direct` then runs `lotConsumptionBlock`, and `UNSOUND_LOT_GRADES` contains `'cull'`, so every cull lot is refused with `enablingTool: sample_lot`. There is no sample/regrade path that clears a cull flower lot; `disposeFlowerLot` is the only exit, at a cost. The catalog channel is decorative.
- **The sale tools' provider schemas omit their own business arguments.** `mutationToolArgKeys` keeps only keys whose words appear in the tool description, so native function-calling models see no `crop`, `quantity` or `lotId` on `sell_direct` and no `cropId`/`quantity` on `settle_florist_demand`. Text-mode calls still work through the broad dispatch validation, but a native tool caller cannot express the call.
- Trying to sell a cull lot through `florist_direct` does not refuse - it permanently disposes of the **whole lot** (100 bunches for a 10-bunch request) and charges 25c/bunch.

## Fix

- `food-safety.ts#UNSOUND_LOT_GRADES`: remove the generic `'cull'` (or special-case ornamental cull lots) so the catalog cull buyer can take them; keep the paid disposal as the fallback for non-flower culls. Add a regrade/sample enabling path if the block is intentional.
- `registry.ts`: add `sell_direct` and `settle_florist_demand` to `REQUIRED_TOOL_ARGS` (crop/quantity/lot alternatives) or give them hand-written closed schemas; alternatively name the arguments in their descriptions so `mutationToolArgKeys` keeps them.
- `market-channels.ts#sell_direct` disposal branch: dispose only the requested quantity, or return a refusal naming `flower_cull`/`dispose_flower_lot` instead of silently destroying the lot.
