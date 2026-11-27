# Stage 9 — Driver duties and interactions with crops, bins, machines and stakeholders

This stage checks that haul work reaches real state: grain moves from bin/field inventory to buyer, freight and shrink settle through the sale path, queue wait delays the receivable, the fuel reserve debit persists, and observation reports the block reason.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Result |
|---|---|---|---|
| Grain moves bin/field → buyer lot | source-verified | `engine/crop-haul.ts:24-110`; `engine/crop-completion.ts:1452-1453` | Pass |
| Freight + shrink + drying settle through sale | source-verified | `tools/registry/logistics.ts:788-804,1053-1126,1288` | Pass |
| Queue wait delays receivable | source-verified | `tools/registry/logistics.ts:1058-1080` (`DELIVERY_DEFERRED`) | Pass |
| Fuel reserve debit persists | source-verified | `engine/machinery-system.ts:253-258`; `engine/machinery.ts:912-932` | Pass |
| `buildObservation` reports driver skill, CDL, hours, fuel, load, queue, next tool | source-verified | `engine/observe.ts:127-145,732-752,1829-1837`; `engine/observe-views.ts:1917-1935` | **Partial — LOG-009** |
| Caller price ignored at elevator | source-verified | `tools/registry/logistics.ts:1040,1440` | Pass |

## Full trace

**Public tool/action + exact schema.** `haul_load`, `settle_elevator`, `get_elevator_matrix`, `schedule_delivery`, `dry_batch`, `refuel`, `get_observation`. `settle_elevator` accepts `lotId`/`ticketId`, `quantityBu`, `priceCentsPerBu` (legacy path), `inspect`; `premiumCentsPerBu` is echoed in `ignoredArgs` (`tools/registry/logistics.ts:1040,1440`).

**Registration / availability.** `logisticsToolEntries` once (`tools/registry.ts:147`); storage/logistics tools at `tools/registry/storage.ts` and `tools/registry/logistics.ts`.

**Handler.** `settle_elevator` (`tools/registry/logistics.ts:942-1490`) resolves the persisted lot, prices from the engine quote via `destinationRealizedPriceCents`, computes standing/delivery-miss penalties (1042-1046), rejects deferred deliveries (1067-1080), applies drying credit and shrink (1085-1126), and posts cash/crop-sales lines (1288+).

**Engine mutation.** `applyHaulWorkOrder` (`engine/crop-haul.ts:24-110`) subtracts `effectData.bushels` and proportional value from the source lot, mints `L-${order.id}-ELEV` at `ELEVATOR_RECEIVING_STRUCTURE_ID` carrying moisture/test weight/grade/drying provenance, posts a `storage` handling debit / `cash` credit, increments `elevator.tickets`. `unifiedReceivingQueue` (`tools/registry/logistics.ts:395-400`) and `elevatorQueueThroughput`/`elevatorQueueWaitHours` (`engine/elevator.ts:407-430`) model queue; deferred throughput returns `DELIVERY_DEFERRED`. Fuel burn/debit occurs in `createMachinerySystem` (`engine/machinery-system.ts:253-258`) and persists on `MachineState.fuelTankL`.

**Scheduler / Night caller.** `createSchedulerSystem` completes the haul work order and calls `applyCropWorkOrderCompletion` (`engine/scheduler/index.ts:1660-1691`), which dispatches to `applyHaulWorkOrder` (`engine/crop-completion.ts:1452-1453`). Night machinery pass applies fuel reserve (stage 4).

**Persisted state + invariants.** `state.inventory` lots with `storageStructureId`, `buyerId`, `valueCents`, `quantity` (`engine/state/storage-state.ts`); `elevator.tickets`; ledger postings; validated by hub invariants including non-negative quantities and `ledger cash === finance.cashCents`.

**Observation / alert.** `Observation.fuel` reports `lowReserveCount`, `enablingTool: 'refuel'` (`engine/observe.ts:127-145`); `CrewReadinessObservation` reports role/skill/fatigue/certifications/qualifiedOperations (`engine/observe.ts:732-752`). **Not reported:** wage, hours used today, load weight, queue position or a per-haul block reason (LOG-009). `DELIVERY_DEFERRED` and `FUEL_RESERVE_LOW` are specific alerts with enabling tools.

**Ledger / NAV settlement.** Freight (`marketing`/`cash`), handling (`storage`/`cash`), drying/shrink/grade lines in `settle_elevator`, queue idle cost in the ticket (`tools/registry/logistics.ts:568,587`), fuel (`fuel`/`cash`) — all consume persisted state, not caller labels.

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass · Effective Pass · Observable **Partial (LOG-009)** · Settled Pass · Repeatable Not re-probed.

**Stage verdict: Mostly functional.** The physical/economic chain from bin to buyer is real and settled from persisted truth; the observation surface omits several driver-specific decision fields.
