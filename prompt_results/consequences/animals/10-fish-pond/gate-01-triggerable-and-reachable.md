# Gate 1 — Triggerable and reachable

**Verdict: pass (with open caveats).** Every modelled fish-pond consequence has a registered public tool and a Night caller. No helper-only claim is counted as implemented.

## Public surface and reachability (source-verified)

| Public tool | Phase | Handler → engine | Live caller proof |
|---|---|---|---|
| `build_fish_pond` | M/A/E | `crop-animal-expansion.ts` → `buildFishPond` | registry order 149 (domain `livestock`) |
| `create_fish_harvest_work_order` | M/A/E | → `createFishHarvestWorkOrder` | order 149.5 |
| `stock_fish_pond` | M/A/E | → `stockFishPond` | order 150 |
| `harvest_fish_pond` | M/A/E | → `createFishHarvestWorkOrder` / `harvestFishPond` | order 151 |
| `sell_fish` | M/A/E | → `fishLienSaleGuard` + `sellFish` | order 152 (domain `markets`) |
| `get_fish_pond_status` | `*` | → `fishPondStatus` (read-only) | order 152.5 |
| `manage_fish_pond` | M/A/E | action `care` / `aerate` / `treat` / `repair` → `careForFishPond`, `aerateFishPond`, `treatFishPond`, `repairFishPond` | order 152.6 |
| `advance_aquaculture_night` | `*` | read-only preview of `fishPondStatus` (never mutates) | order 152.7, `readOnly: true` |

- Availability predicate: `availableToolsForState` (`tools/registry.ts`) applies phase + domain prerequisites + `LIVESTOCK_ONLY_TOOLS`. The fish tools are **not** in `LIVESTOCK_ONLY_TOOLS` and carry no `available`/`prerequisite` predicate, so `build_fish_pond` is reachable before any herd or pond exists.
- Registration: all are in the immutable `TOOL_REGISTRY`; none is a placeholder, so `providerVisibleTools` does not hide them.
- Night scheduler: `src/farmbench/engine/systems.ts#createAquacultureSystem` registers the `aquaculture` system (tick order includes `'aquaculture'`), calling `advanceAquacultureNight(state, context.completedClock, systemSeed(context))`. It self-gates on `clock.phase === 'night'`.
- Schema: generated fallback schemas exist (`input-schema-fallbacks.json`): `build_fish_pond:[acres]`, `stock_fish_pond:[fingerlings,pondId]`, `sell_fish:[quantityLb]`, `get_fish_pond_status:[action]`, `manage_fish_pond:[action,ration,pondId,points]`, `harvest_fish_pond:[pondId,workOrderId]`.
- Work-order path: `create_fish_harvest_work_order` → `activate_work_order` → `harvest_fish_pond`. Fish harvest uses the `SPECIALTY_HAND_HARVEST_CROPS` exemption in `scheduler/machine-capability.ts`, so no scoped fish header is required; a missing harvest-capable implement fails with `IMPLEMENT_INCOMPATIBLE` and `enablingTool: 'buy_machine'`.

## Reachable failure cases

- Overstocking, out-of-season stock, duplicate stock, insufficient funds: `stockFishPond`.
- Skip care, ration `under`/`over`: `careForFishPond` + Night.
- Drought/well curtailment: `advanceAquacultureNight` → `pondWaterSupplyL` / `pondDroughtSeverity`.
- Oxygen crash, disease pressure: Night + `aerateFishPond` / `treatFishPond`.
- Structure breakdown: Night wear + event damage; `repairFishPond`.
- Harvest refusal: `harvestFishPond` (`WORK_ORDER_REQUIRED`, `WORK_ORDER_NOT_ACTIVE`, `NOT_READY`, `NO_SURVIVORS`, `OUT_OF_SEASON`, `POND_NOT_STOCKED`).
- Sale refusal: `sellFish` (`INVALID_QUANTITY`, `INSUFFICIENT_INVENTORY`, `DEAD_FISH_NOT_SALEABLE`, `SALE_REQUIRES_LIEN_RELEASE`, plus shared food-safety blocks).

## Unreachable / helper-only cases (not counted as implemented)

- `species-husbandry.ts#fishSpillContainmentQuote` has **no caller** — spill containment is not reachable (F-11).
- `POND_MASS_MORTALITY_SHARE` notice branch is mathematically unreachable with `FISH_DAILY_MORTALITY_RATE` (F-05).
- `worstNightDeaths` is persisted but no readout or gate consumes it (F-05).
- Dissolved oxygen and fish disease are **implemented** (`pondOxygenPct`, `pondDiseasePressure`) — not gaps.
- No dedicated fish buyer channel exists; the sole lawful outlet is `sell_fish`, and `buyerChannelGate` stays honey-only.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | see table above; fallback schemas generated from handler arg keys |
| Registration and availability predicate | `TOOL_REGISTRY` (crop-animal-expansion.ts), `availableToolsForState` (phase only for fish) |
| Handler | `crop-animal-expansion.ts` fish entries |
| Engine mutation | `buildFishPond`, `stockFishPond`, `careForFishPond`, `aerateFishPond`, `treatFishPond`, `repairFishPond`, `createFishHarvestWorkOrder`, `harvestFishPond`, `sellFish`, `advanceAquacultureNight` |
| Scheduler/Night caller | `systems.ts#createAquacultureSystem` → `advanceAquacultureNight`; `scheduler/index.ts` for harvest order |
| Persisted state | `extendedSystems.aquaculture.ponds[]`, `structures[]`, `inventory[]`, `ledger`, `notices`, `workOrders[]` |
| Observation/alert | `get_fish_pond_status`; pond alerts in `observe-alerts.ts`; `POND_*` notices |
| Recovery action | `manage_fish_pond` (care/aerate/treat/repair), wait for water, `harvest_fish_pond`, `sell_fish` |
| Buyer/disposal gate | `sell_fish` + `fishLienSaleGuard` + `fishLotConsumptionBlock`; nightly disposal ledger |
| Ledger/NAV settlement | `postLedgerEntry` on build/stock/care/aerate/treat/repair/disposal/sale; `pondStructureConditionCents` |
| Exact source symbol | `src/farmbench/engine/animal-enterprises.ts`; `src/farmbench/tools/registry/crop-animal-expansion.ts` |
| Evidence class | `source-verified` |
