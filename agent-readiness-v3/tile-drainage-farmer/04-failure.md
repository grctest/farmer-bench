# Stage 4 — Failure

**Question:** are blowout probabilities, failure pricing, repair costs, and sediment-loss charges
live and settled?

## Intended behavior (lat.md)

`tileBlowoutProbability` models failures; `applyTileBlowout` and `repairTileBlowout` price failure
and repair; `waterwaySedimentLossKgHa` prices erosion
[[lat.md/land-water.md#Drainage]]. Ledger postings carry install, repair, and sediment costs
[[lat.md/finance.md#Ledger]].

## What works now

- Blowout probability is live in the standard tick: `src/farmbench/engine/agronomy.ts` lines
  465–539 calls `stormTileBlowoutProbability` (weather-conditioned) with a seed-addressed roll on
  the `weather` stream, then `applyTileBlowout`. Probe math: poor+blocked+heavy-rain base
  probability `0.396`, storm-conditioned `0.692`. Forced state at day 92 with seed `tile-0`
  produced `tileBlowout:true`, notice `TILE_BLOWOUT`, and a `repair_tile` work order.
- Failure pricing is real: `tileBlowoutRepairCostCents` = `8%` of install cost
  (`src/farmbench/engine/tile-drainage.ts#tileBlowoutRepairCostCents`, lines 339–346). Probe:
  `304,000c` on a 40-acre `$950/ac` system. `applyTileBlowout` sets `tileBlowout:true`, clears
  `outletBlocked`, and degrades `tileCondition` to `0.6×` (`#applyTileBlowout`, lines 349–364);
  effective coefficient fell `0.15 → 0.05` in the probe.
- Repair settlement is wired (post-v2 FIXED, verified): `applyTileBlowout` queues a `construct`
  work order with `effectData.kind:'repair_tile'` and `repairCostCents`
  (`agronomy.ts`, lines 511–536). `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
  dispatches `repair_tile` (lines 895–900) to
  `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion` (lines 129–184), which
  calls `repairTileBlowout`, posts a balanced `Repair tile (<id>)` `structures`/`cash` entry,
  and stamps `lastTileInspectionDay/Year`. Probe: after completion the blowout flag was `false`,
  cash fell by the repair cost, and the last ledger memo contained `Repair tile`. The scheduler
  calls `applyFieldOperationCompletion` on completed orders
  (`src/farmbench/engine/scheduler/index.ts`, line 1195). The regression in
  `tests/unit/engine/c2-wiring.test.ts:63` covers the same path.
- Invariants validate the repair effect shape (`src/farmbench/engine/state/invariants-foundation.ts`,
  line 799 checks `effect.kind === 'repair_tile'` requires `repairCostCents`).

## What is broken / missing now

- **Repair orders are not auto-runnable (D-04).** `agronomy.ts` creates the order via
  `createWorkOrder` without `machineId`/`operatorId`; `createWorkOrder` defaults status to
  `'proposed'` (`src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`, line 404) and
  `machineId/operatorId` to `null` (lines 399–400). The scheduler only advances queued/bound
  orders, so unless the agent calls `activate_work_order` with `machine_id` and `operator`, the
  blowout persists and the field drains at the post-blowout fraction (`0.15` of design). Probe:
  the auto-created order was `{status:'proposed', machine:null, operator:null}`; the main
  observation does emit the correct enabling alert, but `get_field_status` does not.
- **Sediment / erosion loss never settles (D-05).** `waterwaySedimentLossKgHa`
  (`src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa`, lines 394–412) is not called
  anywhere in `src/`; there is no ledger posting for degraded waterways. Probe of the helper
  returned `588 kg/ha` for degraded conditions, but nothing charges it in a live run.
- `waterwayConveyanceShare` (`#waterwayConveyanceShare`, lines 176–180) and
  `waterwayAnnualMaintenanceCents` (`#waterwayAnnualMaintenanceCents`, lines 422–426) are dead:
  no conveyance benefit, no waterway upkeep cost.
- `outletControl` cannot increase blowout risk in practice (D-01): a `controlled` outlet should
  plausibly raise failure odds when water is held, but the probability math ignores it.

## Exact fixes

1. In `src/farmbench/engine/agronomy.ts#(blowout block)`, create the repair order with
   state-derived capacity (`machineId`/`operatorId`) or queue it and emit a high-severity
   `TILE_BLOWOUT` notice whose message names `activate_work_order` plus a concrete order id, so
   the enabling step is unambiguous. Consider auto-binding a free machine/operator as the
   scheduler does for tool-created orders.
2. Wire `waterwaySedimentLossKgHa` into the agronomy night pass using seeded weather and slope,
   and post the resulting loss to the `losses` account (mirror the priced repair posting in
   `src/farmbench/engine/crop-completion.ts`, line 1096).
3. Call `waterwayConveyanceShare` in the field water balance and `waterwayAnnualMaintenanceCents`
   in the upkeep/night pass so a maintained grassed waterway actually reduces runoff and costs
   money, while a degraded one produces a charged sediment loss.

See [D-01, D-04, D-05](findings-and-fixes.md).
