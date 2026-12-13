# Stage: work-order settlement and dead ends

Design intent read from `lat.md/scheduler.md` (Work orders, Carry-over,
Contractor service contracts), `lat.md/crop-operations.md` (Operation
handlers), `lat.md/compliance-trade.md` (Application label checks) and
`lat.md/machinery-labor.md` (Contractor capacity).

## Immediate hire executes inline

`hire_contractor` without `startDay`/`bookOnly`
(`hire-contractor.ts:701-1190`):

1. Calls `bookContractor` for the current week (703-712) and refuses if the
   pool cannot take `crewDays` (713-734).
2. Derives `ratePerAcre` from the published quote (735-758) and refuses if cash
   is short (764-775).
3. Builds a synthetic **completed** work order with `machineId: 'CONTRACTOR'`,
   `operatorId: 'CONTRACTOR'` and runs the real completion handler:
   - harvest: `applyCropWorkOrderCompletion` (854-983);
   - spray: `applySprayWorkOrder` (984-1046);
   - tiling: `contractorTileInstallEffect` (1047-1059);
   - till: `applyFieldOperationCompletion` (1060-1087).
4. Posts one `contractor_expense` (or `structures` for tile) / `cash` entry
   (1088-1100), appends the completed order (1104-1137) and applies +2
   contractor reputation (1138-1153).

Because the order is completed by the handler, the scheduler is never
involved, and no crew-days are persisted (F-09-03). No owned machine wears or
burns fuel (1182-1184).

## Booked windows settle at Night

`labor-system.ts#runNightDomainPasses` calls
`settleDueContractorBookings` (`labor-system.ts:563`,
`coop-system.ts:967-1282`) on the Night tick. A booking is due when
`(dueYearIndex ?? current) * 365 + dueDay <= now` and `amountCents > 0`
(974-980). For each due item:

- expired/stale (>7 days), unaffordable after 3 deferrals, or past its written
  `endDay` -> 25% forfeiture and removal (991-1044);
- unaffordable -> one-day deferral up to 3 (1045-1075);
- `till` -> skipped on a tillage conflict; deferred while untrafficable
  (1076-1139);
- `combine_harvest` -> defers until the stand is mature and a crop catalog is
  supplied; then applies harvest completion (1140-1187);
- `spraying` -> requires a **completed** `spray_field` order on the same field
  carrying this `bookingId`, else forfeits (770-780, 1189-1201);
- `plant`/`drill` -> requires a **completed** `plant_field` order with this
  `bookingId`, else defers and after 3 forfeits (790-802, 1202-1208);
- other services apply their effect (tiling, till, recorded-only no-op), then
  the locked cost posts and +2 standing applies (1222-1279).

The settlement charges the locked cost - the rate agreed at booking - not a
re-quote, so the agent is protected against later pool tightening.

## Dead ends on a zero-owned-machine farm

1. **Planting is impossible** (F-09-01). `plant_field` calls
   `maybeActivateCropWorkOrder(requireRunnable: true)`
   (`registry-work-order-planting.ts:1599-1601`), which calls
   `bindRunnableCropWorkOrder` (`registry-work-order-zones.ts:269`). That
   helper iterates `state.machinery.machines` only; with none it returns
   `NO_CAPABLE_EQUIPMENT` (tail of the function). The booking id is stored in
   `effectData.bookingId` but never waives the machine bind, and the Night
   settlement then waits for that exact bound order (`coop-system.ts:790-802,
   1202-1208`) until it forfeits. The `hire_contractor` description's advice to
   "book a future window and call plant_field with the returned booking id" is
   therefore not satisfiable without owned machinery.
2. **No contractor service at all** for fertilize, lime, irrigate, weed/mow,
   mulch, roll, stone-pick, construct or repair-tile (F-09-08 in the old
   numbering; kept as a scope note here). These operations have no booking
   path, so a zero-machine farm simply cannot do them.
3. **Recorded-only services** - hauling, trucking, baling
   (`hire-contractor.ts:60-64`, `coop-system.ts:822-830`) - charge and move no
   grain; grain delivery still needs the owned-truck logistics path.

## Immediate spray bypasses the label gates

The gated `spray_field` path runs `checkZoneSprayBlocks`,
`checkStandardSprayBlocks` and `applySprayLabelChecks`
(`registry-work-orders.ts:2041-2108`). The contractor spray path calls
`applySprayWorkOrder` directly (`hire-contractor.ts:1039-1045`), and
`applySprayWorkOrderCore` (`crop-operations.ts:852+`) consumes inventory
without refusing a shortfall. So an immediate contractor spray can apply a
product with an active PHI/REI/plant-back/buffer/stage/rate violation, or even
with no product on hand, and still write the field/residue consequences.
Classified F-09-02 (High).

## Profitability

Not re-probed. Source-only cost basis: the locked cost is
`contractorRate(base, remaining) * acres`, rising quadratically toward 2.5x as
the pool empties, plus the 25% forfeiture risk. No measured season result is
claimed.
