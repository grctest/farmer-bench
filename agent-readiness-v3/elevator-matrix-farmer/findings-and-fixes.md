# Consolidated findings and fixes (v3, fresh)

Actionable index across the seven stage documents. **Probe** = reproduced with a seed-1 dispatcher run through `createRun` → `createSession` → `invokeTool`; **code-read** = confirmed by direct source inspection. All line numbers are from the current tree. This scenario has no v1/v2 folder of its own, so every finding is NEW or marked FIXED-after-prior-remediation; a short cross-persona note is included at the end.

## Critical

### F-01 — A completed haul kills the run; elevator settlement is unreachable (NEW, open, probe)

- **Where:** `src/farmbench/engine/crop-haul.ts:15-77` (`applyHaulWorkOrder` appends `L-${order.id}-ELEV` with `storageStructureId: 'elevator'` at `:64-69`); `src/farmbench/engine/state/invariants.ts:400-408` (`assertStorageAssignments` throws when a lot's structure id is not in `state.structures`); `src/farmbench/tools/registry/logistics.ts:556-565` (`settle_elevator` requires `lot.storageStructureId === 'elevator'`).
- **Symptom:** seed-1 probe `schedule_delivery` OK → `haul_load` OK (`WO-001`) → `activate_work_order {id:'WO-001', machineId:'utility_tractor_75', operatorId:'W-owner'}` OK → advance day → `TypeError: inventory lot L-WO-001-ELEV references missing storage elevator` from `runScheduler`/`runTick`. The canonical opening structures are `barn`, `machine_shed`, `grain_bin_hopper`, `fuel_tank`, `water_system`, `perimeter_fence` — no `elevator`. All subsequent calls fail; `settle_elevator` can only be probed by injecting an elevator structure.
- **Why untested:** the shipped scripted driver books via `sell_spot(scheduleHaul:true)` and never calls `haul_load` (`lat.md/runner-scripts#Scripted runs and runners#Scripted farm driver`), so `applyHaulWorkOrder`'s completion path is not exercised through the dispatcher.
- **Fix:** either add a canonical receiving structure with `id: 'elevator'`, `capacityUnit: 'bu'` to the opening scenario, or add an explicit `atElevator: true` lot flag exempt from `assertStorageAssignments` and check that flag in `settle_elevator`. Add a dispatcher regression test: book → haul → activate → advance day → settle, asserting no throw and a cash increase.

## High

### F-02 — `haul_load` leaves a `proposed` work order with no recovery hint (NEW, open, probe)

- **Where:** `src/farmbench/tools/registry/logistics.ts:376-387` calls `createOperationWorkOrder` directly; `src/farmbench/tools/registry-work-orders.ts:1376-1406` (`maybeActivateCropWorkOrder` is the auto-bind path used by other crop tools).
- **Symptom:** probe `haul_load` returned `status: 'proposed'`, `machineId: null`, `operatorId: null`; after a day advance the lot was still in the yard and `settle_elevator` returned `NOT_AT_ELEVATOR`. The tool description (`logistics.ts:257-258`) never names `activate_work_order`.
- **Fix:** call `maybeActivateCropWorkOrder` in both `haul_load` and `scheduleHaulBooking`; when binding cannot happen, annotate the result with `workOrderId` and `enablingTool: 'activate_work_order'` as work-order tools already do.

### F-03 — Destination ranking is cosmetic for realized price (NEW, open, probe)

- **Where:** `rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:79-154`) → `elevatorBuyerAlternatives` (`src/farmbench/engine/elevator.ts:435-511`); but `sell_spot` prices from a single elevator quote (`src/farmbench/tools/registry/markets.ts:203-212`) and `settle_elevator` takes no `dest` argument (`logistics.ts:528-576,801-812`).
- **Symptom:** probe `sell_spot` with `destination: 'elevator'|'processor'|'feed_mill'` all returned `priceCentsPerUnit: 460` and `netRevenueCents: 458850`; the ranked list is only in `data`. `settle_elevator` has no destination field at all.
- **Fix:** resolve the ranked buyer in `settle_elevator` from a `dest` argument and use its premium/basis-adjusted price as the base for `settledLotPriceCents`; mirror it in `sell_spot` when `enforceDelivery` is true; post the ranked `netRevenueCents`, not just report it.

### F-04 — Delivery enforcement is off on the canonical seed-1 run (NEW, open, probe + code-read)

- **Where:** `src/farmbench/engine/market-system.ts:47-70` (`deliveryEnforcementEnabled`); probe showed `configId: 'standard'`, `state.elevator: null`, so it returns false. The entire guard in `sell_spot` (`markets.ts:245-316,483-516,682-704`) is then skipped.
- **Symptom:** a plain `sell_spot` on seed 1 never ranks, books, checks queue, or tracks standing; the persona's whole edge is opt-in via a hidden state/config condition or an explicit `enforceDelivery: true` argument no observation mentions.
- **Fix:** make delivery enforcement the default for grain lots in the opening scenario (or set `state.elevator`), and add an observation hint naming `schedule_delivery`/`get_elevator_matrix` when a bu lot is present. Keep an explicit override for legacy comparability.

### F-05 — Missed delivery windows have no cash penalty (NEW, open, probe + code-read)

- **Where:** `src/farmbench/engine/market-system.ts:537-594` and `src/farmbench/tools/registry/markets.ts:612-655` write `counterpartyStanding`; grain pricing reads only reputation (`counterpartySalePriceCents`, `markets.ts:203`) and `marketPrice` (`logistics.ts:576`).
- **Symptom:** probe with a delivered lot on day 2 and a day-1 window: `missed: true`, `daysLate: 1`, `standing: 64`, but price 460c and net 458,850c — identical to on time. `haul_load` also consumes the delivery row (`logistics.ts:354-375`), so a hauled-but-unsettled lot never registers a miss.
- **Fix:** apply a published miss penalty to the buyer's sale price at the next settlement; keep delivery rows until settlement (with a `hauled` marker); derive inline window dates from state instead of caller args.

### F-10 — No profitable fixed-seed year and no elevator-matrix driver (still-open, code-read)

- **Where:** `docs/reference/scripted-year-baseline.json:14-44` (seed 1 −5,634,594c; seeds 2/3 −5,100,325c / −4,928,778c); `src/farmbench/runner/lifecycle-drivers.ts` has no elevator/delivery driver; `scripts/check-reference-year.ts` enforces no profitability floor (`lat.md/validity-evidence#Baselines`).
- **Fix:** add an `elevator_matrix_year` driver and band, assert chosen-buyer cash beats worst-buyer cash on seed 1, and only add a profitability floor when external fixed-cost/yield calibration is available. This is the cross-persona external-data item recorded in `lat.md/agent-readiness#Agent readiness audits`.

## Medium

### F-06 — Reputation is half-wired on grain sales (NEW, open, probe + code-read)

- **Where:** `counterpartySalePriceCents` (`market-system.ts:778-792`) is used by `sell_spot` (`markets.ts:203-207`) but not by `settle_elevator` (`logistics.ts:567-576`); `settledLotPriceCents` floors at the graded market quote (`market-sale-paths.ts:134-163`); `reputationTermsMultiplier` (`reputation.ts:67-69`) has no live caller.
- **Symptom:** score 0 quote 437c but effective price 460c and net 458,855c on a `valueCents`-bearing lot (neutral nets 458,850c); score 100 nets 481,792c. `settle_elevator` nets 460,000c at both score 0 and 100.
- **Fix:** apply the reputation multiplier after the settled-price floor and route `settle_elevator` through `counterpartySalePriceCents` + `recordSaleReputation`; wire or remove `reputationTermsMultiplier`.

### F-07 — No pre-truck preview of ranking, queue, or dockage (NEW, open, probe)

- **Where:** `rankHaulDestinations` is not registered (`rank_haul_destinations` → `UNKNOWN_TOOL`); `get_market_offers` returns buyer ids/slots only (`src/farmbench/tools/registry/observe.ts:1321-1369`); `get_elevator_slots` reads NPC arena data (`foundation.ts:334-353`), not the farm booking queue used by settlement.
- **Fix:** add a `readOnly` `get_elevator_matrix` tool wrapping `rankHaulDestinations` + `buildSettlementTicket` preview, and surface ranked/queue/dockage lines in `buildObservation` for a bu lot.

### F-08 — Published-but-dead elevator helpers and duplicated fee (NEW, open, code-read)

- **Where:** `elevatorSettlementCents` (`elevator.ts:246-256`), `gradeDiscountTableCents`/`gradeDiscountCents` (`:259-267`), `selectElevatorBuyer` (`:514-528`) are only exported through `src/farmbench/public/engine-markets.ts:38-40` and `public/engine.ts:479,536,813`. `ELEVATOR_HANDLING_CENTS_PER_BU` is declared at `logistics.ts:52` and copied privately at `src/farmbench/engine/crop-haul.ts:10-11`.
- **Fix:** make the settlement helper the single net-calculation call (or delete it and correct `lat.md/marketing-channels#Elevator and freight`); have `rankHaulDestinations` use `selectElevatorBuyer`; import one shared handling-fee constant.

### F-09 — Queue idle cost comes from leftover farm overbooking, not shared queue (NEW, open, probe + code-read)

- **Where:** `logistics.ts:588-602,837-857` computes wait from `bookedDeliveryBu(...) - quantity` after `haul_load` consumed the exact booking; `get_elevator_slots` reads `state.competitors.elevatorSlots` (`foundation.ts:334-353`).
- **Symptom:** exact booking → `queueWaitHours: 0`, zero idle charge; leftover 4,900 bu booking on a 1,000 bu lot → 7.8 h, 35,100c charge. NPC arena slots never enter the calculation.
- **Fix:** unify the queue view (farm bookings + NPC arena) and price idle cost from it; document that overbooking creates demurrage.

## Verified working after prior remediation (do not break)

- **F-11 / grade-moisture settlement:** `gradeDiscountFromPriceCents`, `settledLotPriceCents`, `elevatorScaleShrink`, `elevatorDryingFeeCents`, cracked/bin-mixing/mycotoxin/inspection dockage, and `buildSettlementTicket` all reach cash with caller marks ignored (`market-sale-paths.ts:21-172`, `logistics.ts:621-872`, `elevator.ts:716-759`; probe).
- **F-12 / schemas and slot cap:** fallback arg tables expose `inspect`, `quantityBu`, `priceCentsPerBu`, `dest`, `deliveryDay`, `bushels` (`input-schema-fallbacks.json`, `input-schema-fallbacks.ts:24-155`); `schedule_delivery` enforces `ELEVATOR_DAILY_BU_CAP` with `SLOT_FULL` and `nextAvailableDay` (`logistics.ts:479-505`; probe).
- **F-13 / inspection defects:** seeded on the `events` stream by lot id and day, opt-in, only downgrades (`elevator.ts:590-648`, `logistics.ts:771-789`; probe).
- Shared dispatcher guarantees (envelopes, phase gating, idempotency, work orders, RNG streams, NAV, persistence) behave as documented in `lat.md/tools` and `lat.md/simulation`.

## Related cross-persona findings (reference only, not copied)

The closest prior folder is v2 `identity-preserved-contract-grain-farmer`. Its elevator-related items were re-checked against current source: the elevator premium and drying double-charge fixes (v2 F-03/F-04) are still present at `src/farmbench/tools/registry/logistics.ts:744-769,624-644`; the `specialty_sale` lever gate bug (v2 F-08) was addressed in later remediation, but the general "no elevator/haul lever" gap remains as F-07 here; the sprayer-clean `snapshot()` crash (v2 F-01) no longer reproduces in current code. The v2 profitability finding (v2 F-10) remains open as F-10 with the current seed-1 number.

## Suggested verification after fixes

```sh
bun run check
bun run reference:check
bun run farmbench run --driver scripted_farm_year --seed 1
```

Add a seed-1 elevator probe that books the top-ranked buyer, hauls, activates, advances a day, settles with `inspect: true`, and asserts: no dispatcher throw, cash increases by the ticket net, a worse-ranked destination nets strictly less, and a missed window reduces the next settlement's net.
