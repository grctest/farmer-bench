# Stage 2 — Cheap establishment (cheapest seed, direct seeding, deposit / short fill / seed units)

**Verdict: Fully functional.** Evidence class: **source-verified**. Seed/ruleset/opening scenario/active domains: N/A (no run). Horizon: 365 days / 4 phases / 1,460 ticks. Runtime behavior **not re-probed**.

## Public tools and exact surface

| Tool / action | Phase | Domain | Registration | Availability predicate | Evidence |
|---|---|---|---|---|---|
| `order_input` (seed) | M/A/E | `inputs` | `src/farmbench/tools/registry/inputs.ts:158` (`inputsToolEntries`) | none beyond phase; needs cash for deposit | source-verified |
| `plant_field` (direct seed) | M/A/E | `field_work` | `src/farmbench/tools/registry/field-work.ts:291` | `availableToolsForState` phase gate; seed inventory gate at activation | source-verified |
| `start_work_order` / `activate_work_order` | M/A/E | `scheduler` | `registry/scheduler.ts:342`, `:388` | phase; resources re-derived at activation | source-verified |

Schema admission for `plant_field` is recorded in `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:1391`; generated/alias keys are normalized by `registry-types.ts#normalizeToolArgKeys` and validated by `runner/tool-validation.ts#validateToolArgs`. Dispatcher applies normalization immediately before `invokeToolCore` (`dispatcher.ts:1361`). One registration each; no placeholder/shadow (source-verified).

## Evidence matrix

| Gate | Source evidence | Result |
|---|---|---|
| **Exposed** | `inputs.ts#inputsToolEntries`, `field-work.ts#fieldWorkToolEntries`, `TOOL_ARG_KEYS_BY_NAME`, `providerVisibleTools`, `exportToolSchemas` | Pass |
| **Reachable** | no opening-state domain prerequisite for flowers; `requireSeedInventoryForPlantOrder` returns `INSUFFICIENT_INVENTORY` with `enablingTool: 'order_input'` when short (`input-market.ts:1457-1471`) | Pass |
| **Executed** | `placeInputOrder` (`input-market.ts:596`) mutates state; planting binds through `maybeActivateCropWorkOrder` and consumes seed once (`consumeSeedInventoryForPlantOrder`, `input-market.ts:1489`); `runScheduler` consumes at binding (`scheduler/index.ts:1448`) | Pass |
| **Effective** | `seedRateSeedsPerAcre` (`seed-populations.ts:203`) converts catalog rates to whole seeds; `settleCropNutrientsAtHarvest`, stand population/establishment use real seed | Pass |
| **Observable/recoverable** | `get_input_market` shows seed vs plug prices and ETAs; shortage alert `SEED_INVENTORY_SHORTAGE` names `order_input` (`marketing-channels.md:121-125`) | Pass |
| **Settled/durable** | deposit posted and forfeitable; `ALREADY_CONSUMED` guard keyed by work-order id (`input-market.ts:1495-1506`); invariant checks safe-integer seed quantities | Pass |
| **Repeatable** | unique work-order ids via `allocateWorkOrderId`; consumption seam persists across cycles | Pass |

## Complete trace

- **Cheapest eligible seed:** catalog `products/seed.json` — `seed-cut_flowers` 8c/seed (45,000 seeds/ac reference) vs `plug-cut_flowers` 45c/cell; `seed-sunflower_flowers` 12c/seed vs `plug-sunflower_flowers` 60c/cell. Direct seed is strictly cheaper. `seedPopulationBandFor`/`seedRateSeedsPerAcre` are the unit authorities (source-verified; catalog values are `estimate`/`low` — committed-artifact provenance in `lat.md/flowers.md:17`).
- **Deposit:** `SEED_ORDER_DEPOSIT_PCT = 0.1`, `seedOrderDepositCents` (`input-market.ts:311-321`) returns `max(1, round(cost × 0.1))` for `category === 'seed'`, 0 otherwise; charged inside the prepaid order and forfeited on cancellation (source-verified).
- **Short fill:** `supplierOrderFill` (`input-market.ts:144-172`) floors `(min(stock, qty) × availabilityPct)/100`, returning `OK`/`PARTIAL_FILL`/`STOCK_OUT`; `placeInputOrder` passes persisted stock, supplier standing and shock state (`:596-740`, `:1011`, `:1021`). Caller stock keys are ignored/echoed (source-verified; consistent with historical SS-04 in the sibling seed-supply audit, used only as a lead).
- **Seed units:** `requireSeedInventoryForPlantOrder` requires a whole-number `seedUnits` (`:1440-1455`), resolves the real inventory lot and enforces `available >= required` (`:1457-1471`). `consumeSeedInventoryForPlantOrder` deducts proportional `valueCents` and stamps `inputMarketSeedConsumption.workOrderIds` once (`:1507-1547`).
- **No plugs needed:** planting does not require a transplant batch; `TRANSPLANT_CROPS` (`transplants.ts:18-67`, includes both flower ids — HI-04 resolved) is an *optional* establishment bonus path behind `raise_transplants`/`useTransplantBatch` (`lat.md/crops.md:128`). Direct seeding is the default, real path (source-verified).
- **Handler → engine mutation → scheduler/Night:** `order_input` → `placeInputOrder` (prepaid + scheduled `input_delivery`); `market-system.ts` delivers at the morning tick; `createPlantingWorkOrder` (`registry-work-order-planting.ts`) persists `WorkOrderEffectData`; `runScheduler` consumes seed when the order first binds (source-verified).
- **Ledger/NAV:** deposit and order cash post through `postLedgerEntry`; seed inventory carries book value at par into NAV; no mint path (source-verified).
- **Invariants:** `assertStateInvariants` enforces safe-integer quantity and cash/ledger parity; `assertHistoryAndGradedLots` is unaffected here.

No open finding at this stage. The only caveat is the generic guidance gap MI-14 (Low), recorded in `findings-and-fixes.md`.
