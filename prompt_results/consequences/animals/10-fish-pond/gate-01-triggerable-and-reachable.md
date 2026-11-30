# Gate 1 — Triggerable and reachable

The omission or failure can occur through public tools or the always-on Night system, not only through a helper.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Tools `build_fish_pond` (149), `create_fish_harvest_work_order` (149.5), `stock_fish_pond` (150), `harvest_fish_pond` (151), `sell_fish` (152), `get_fish_pond_status` (152.5), `manage_fish_pond` (152.6), `advance_aquaculture_night` (152.7, read-only preview). Args: `fieldId`, `acres`, `pondId`, `fingerlings`, `workOrderId`, `quantityLb`, `ration`. | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` |
| Registration/availability predicate | Entries are in `TOOL_REGISTRY`; no `placeholder`, so `providerVisibleTools`/`exportToolSchemas` expose them; phase `M/A/E`, `get_fish_pond_status`/preview `*`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#invokeTool` |
| Handler | Each entry calls the engine function directly; `manage_fish_pond` coerces an invalid `ration` to `'plan'`; `harvest_fish_pond` books a proposed order when none is supplied. | `src/farmbench/tools/registry/crop-animal-expansion.ts` lines 423-695; `src/farmbench/engine/animal-enterprises.ts#careForFishPond` |
| Engine mutation | Build/stock/care/harvest/sell mutate `extendedSystems.aquaculture.ponds`, `inventory`, `workOrders`, `structures`, `notices`, `ledger`, `finance.cashCents`; Night mutates health/survival/fingerlings/water stamps. | `src/farmbench/engine/animal-enterprises.ts#buildFishPond`, `#stockFishPond`, `#careForFishPond`, `#harvestFishPond`, `#sellFish`, `#advanceAquacultureNight` |
| Scheduler/Night caller | Aquaculture is unconditional in the standard tick set; `createAquacultureSystem` runs `advanceAquacultureNight` with `context.completedClock` and `systemSeed(context)`; no livestock option required. | `src/farmbench/engine/systems.ts#createAquacultureSystem`, `#standardSystemNames` line 145, `#createStandardSystems` line 189 |
| Persisted state | `FishPondState` fields `fingerlings`, `growthDays`, `healthPct`, `survivalPct`, `ration`, `lastCareYearIndex/Day`, `waterDeliveredLToday`, `waterShortagePct`, `residueLb`; `installedYearIndex`, `stockedYearIndex`. | `src/farmbench/engine/animal-enterprises.ts#FishPondState`, `#AquacultureState` |
| Observation/alert | Night notices `POND_SEASON`, `POND_WATER_SHORTAGE`, `POND_MORTALITY`, `POND_HEALTH_ALERT`, `POND_CARE_DUE`, `POND_HARVEST_READY`; status tool publishes full economics. | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` lines 473-601; `src/farmbench/tools/registry/crop-animal-expansion.ts` lines 637-667 |
| Recovery action | `manage_fish_pond` with `ration` `plan`/`under`/`over` is reachable; water wait is only an absence of curtailment, not a tool. | `src/farmbench/engine/animal-enterprises.ts#careForFishPond` |
| Buyer/disposal gate | `sell_fish` only; `lienSaleGuard` on caller `lotId`; no processor/buyer channel accepts `fish`. | `src/farmbench/tools/registry/crop-animal-expansion.ts` lines 600-631; `src/farmbench/engine/lender.ts#lienSaleGuard` |
| Ledger/NAV settlement | Capital debit `equipment`/credit `cash`; stocking debit `livestock`; care debit `feed`; nightly death debit `losses`; sale debit `cash`/credit `livestock_sales`. | Posting call sites in `src/farmbench/engine/animal-enterprises.ts`; `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Missing mechanisms that cannot be triggered through any public path:

- **MISSING — dissolved-oxygen/aeration action or state field.** No `oxygen`/`aeration` pond seam exists; `aeration` refers only to grain drying (`src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct`).
- **MISSING — fish disease state or treatment tool.** No fish-disease identifier occurs in `src/farmbench/`.
- **MISSING — pond fire, feed/chemical spill, structure-break or rebuild/replace tool.** No such caller exists.

Verdict: Fully functional
Evidence class: source-verified
