# Findings and fixes — crops-only farmer (v6, source-only audit)

Severity key as before. All regressions **proposed only**.

## CRO-V6-01 — Critical — Queued planting never consumes seed; one seed lot can plant many fields free

- **Evidence:** `consumeSeedInventoryForPlantOrder` (`engine/input-market.ts:1408`) sole live caller is bound-at-creation planting (`registry-work-order-planting.ts:1442-1456`, `isBoundWorkOrder` `:103-107`). Activation (`registry-work-order-activation.ts`) and scheduler promotion (`engine/scheduler/index.ts#runScheduler`) contain no seed consumption or inventory recheck (grep-verified); `applyPlantCompletion` reads seed-lot factors but never debits inventory. Proposal gate `requireSeedInventoryForPlantOrder` (`input-market.ts:1350`) checks delivered stock but does not reserve it (contrast fertilizer's `reservedQuantityLb` sum, `registry-work-orders.ts:1524-1535`). Oxidised path: buy seed for one field → create QUEUED plant orders on N fields (no machine/operator args, or fleet busy) → activate each → N stands, seed lot intact for resale/reuse. Money/input mint via omitted debit.
- **Fix:** Consume at activation: in `activateOperationWorkOrder` (and scheduler promotion) for `plant_crop` effects, call `consumeSeedInventoryForPlantOrder` once-keyed by workOrderId; add reservation accounting in `seedInventoryForPlantOrder` (subtract seedUnits of open plant orders, mirroring fertilizer logic); post the seed expense (`postPlantingSeedExpense` path) at activation for queued orders. Bound-at-creation path already consumes — keep its once-key guard.
- **Positive:** queued plant (seed delivered, no operator) → hire/bind operator → `activate_work_order` → seed lot quantity drops by exactly `seedUnits`, second activation returns `ALREADY_CONSUMED`, stand completes normally.
- **Negative:** queued plant → sell/consume the seed lot elsewhere → activation returns `INSUFFICIENT_INVENTORY` with `enablingTool:'order_input'`, order stays queued, no stand, no cash posting.

## CRO-V6-02 — High — No fixed-seed crops-only economic evidence (historical CRO-01, still open)

- **Evidence:** Published reference is the mixed driver, unprofitable seeds 1–3 with `harvestedCropLots:0` (`docs/reference/scripted-year-baseline.json:14-44`). No crops-only driver/artifact found.
- **Fix:** Add a deterministic crops-only scenario (order inputs → plant/tend/harvest/dry/store/sell through public tools, fixed seeds, recorded ruleset/opening) publishing NAV/cash/receivables/inventory reconciliation; keep profitability flags recomputed.
- **Positive:** crops-only seed-7 season completes 365 d with balanced ledger and a published profit figure.
- **Negative:** same scenario with planting before seed delivery fails at the seed gate with no stand/cash change (guard path), terminal state still reachable.

## CRO-V6-03 — Medium — Spray inventory over-commit: no reservation, no activation recheck, full effect on partial chemical

- **Evidence:** Booking checks raw `availableL` only (`registry-work-orders.ts:1909-1916`); fertilizer booking by contrast sums open reservations (`:1524-1535`). Activation has no inventory check (grep). Completion `applySprayWorkOrderCore` consumes `min(stock, quantityL)` (`crop-operations.ts:838-870`) but settles field effects from the booked rate regardless of shortfall.
- **Fix:** Sum open spray orders' reserved litres at booking (mirror fertilizer); recheck at activation; at completion, if remaining stock < required, either fail settlement requeueing the order or scale efficacy by delivered fraction — pick the requeue/fail path for parity with insufficient-input planting.
- **Positive:** two spray orders each needing the full stock: second booking/activation refused or queued with `INSUFFICIENT_INVENTORY`; first completion consumes exactly its litres.
- **Negative:** single spray order with sufficient stock completes unchanged (regression guard for the happy path).

## CRO-V6-04 — Medium — Spray insufficient-inventory returns QUEUED with no persisted order

- **Evidence:** `createSprayWorkOrder` returns `{state (unchanged), code:'QUEUED', data:{workOrderStatus:'queued', …}}` when `requestedL > availableL` (`registry-work-orders.ts:1916-1930`) — no work order is created, no `workOrderId` exists to activate; the field-work wrapper accepts QUEUED as success (`field-work.ts:439-441`).
- **Fix:** Return `INSUFFICIENT_INVENTORY`/`PRECONDITION_FAILED` with `enablingTool:'order_input'` (consistent with fertilizer at `:1539-1550`), or persist a real queued order carrying the reservation. Do not report a status for a nonexistent order.
- **Positive:** spray with insufficient stock → refusal code names `order_input`, `get_work_orders` shows no phantom order; after delivery, re-book succeeds.
- **Negative:** spray with sufficient stock still books/activates normally.

## CRO-V6-05 — Medium — Completion settlement failure keeps `complete` status and posted progress costs, no enabling tool

- **Evidence:** Scheduler posts fuel/wear during progress, then calls completion (`scheduler/index.ts:2403-2435`); on throw, `failCropSettlement` (`:142-175`) only stamps `settlementFailedReason` on the still-`complete` order (complete→failed is illegal) and emits `CROP_SETTLEMENT_FAILED` **without** `enablingTool`; `reverseWorkOrderCosts` is invoked only for the forage-bale block path (`:2360-2371`), not settlement failures.
- **Fix:** On completion throw, reverse the order's progress costs (or transition order to a failed/queued-retry state with stand intact, as the flower-cooler requeue at `crop-completion.ts:1400-1432` does) and attach an `enablingTool` (e.g. `get_work_orders`/`cancel_work_order` + cause-specific tool) to the notice.
- **Positive:** forced completion fault (unknown crop in effect) → order not `complete`, costs reversed, notice names recovery tool, field stand unchanged.
- **Negative:** normal completion path unchanged (same costs, same lot, no notice).

## CRO-V6-06 — Low — Winter wheat (730-d horizon) plantable in a 365-d run; disclosure only

- **Evidence:** Planting returns `requiredHorizonDays/horizonDays/requiresMultiYear` (`registry-work-order-planting.ts:1495-1533`) and field status flags it (`observability.ts:987-1015`), but no gate refuses planting a crop whose harvest window opens next crop year (`HARVEST_HORIZON_REQUIREMENTS.winter_wheat=730`, `run-config.ts:102-104`). Seed+fuel are spent on a stand that cannot be harvested in-horizon.
- **Fix:** Refuse (or require explicit `multiYearOverride:true`, echoed) when `requiredHarvestHorizonDays(crop) > remaining horizon`, mirroring the frost-override pattern.
- **Positive:** 365-d run planting winter_wheat without override → named refusal, no seed consumed.
- **Negative:** 730-d run (or override) plants normally and harvests in year 2.

## CRO-V6-07 — Low — Crops-only persona inherits an opening layer herd it must ignore

- **Evidence:** Opening state always includes H-001 layers with 0 feed/water reserves (`scenario.ts:230-244,786-787`); `hasDomain(state,'livestock')` is therefore true from day 0 (`active-domains.ts:13`), care/mortality/manure processes run against the ignored herd (value write-downs, alerts), and disposing of it requires animal tools the persona forbids itself.
- **Fix:** Offer an opening variant without livestock for crops-only scenarios (scenario/run-config flag), or document in `get_observation` that the opening herd is out-of-persona scope with a one-call `manage_livestock depopulate/sell` disposal path.
- **Positive:** crops-only opening → no livestock domain, no care alerts, NAV unaffected by herd decay.
- **Negative:** standard opening unchanged (H-001 present, chicken persona unaffected).
