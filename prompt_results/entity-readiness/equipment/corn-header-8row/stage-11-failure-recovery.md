# Stage 11 — Failure modes and recovery

This stage asks whether each distinct header failure has a specific non-destructive rejection and a recovery path, and whether invariants prevent a grounded header from work, a lost lot from double credit, or a sold header from remaining in NAV. Evidence is `source-verified`; runtime **not re-probed**.

## Seven gates

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Rejection codes are produced by registered handlers; no placeholder path. |
| Reachable | Pass | Guards execute at creation, activation, settlement and sale. |
| Executed | Partial | Most rejections are specific; a header mismatch at activation is converted to `QUEUED` by the creation wrapper. |
| Effective | Partial | Non-combine mount is not rejected; a grounded header machine is not checked when the combine is bound. |
| Observable + recoverable | Pass | Codes carry enabling tools (`configure_machine`, `repair_machine`, `activate_work_order`, `release_lien`). |
| Settled + durable | Pass | Rejections leave cash/inventory unchanged; `invokeBatch` rolls back. |
| Repeatable + economical | Not verifiable | No fixed-seed probe. |

## Evidence matrix

| Failure | Public tool / exact schema | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Source symbols (file:line) | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Wrong header on soybean | `harvest_field headerId` | field-work entry | creation rejects `IMPLEMENT_INCOMPATIBLE`; activation verdict rejects | creation wrapper converts to `QUEUED` | scheduler rejects again | no lot created | `mismatchLossPct` in data only | none | `registry-work-order-harvest.ts:123-159`; `registry-work-orders.ts:1517-1529`; `machine-capability.ts:169-200` | source-verified |
| Header on non-combine | `configure_machine` | machinery entry | no mount check | header stamped | activation repeats gap | `machine.headerId` | no specific code | none | `machinery.ts#checkMachineConfigure:463-524` | source-verified |
| Missed switch window | `configure_machine` | same | switch hours only in data | no time charged | — | no switch stamp | `data.switchHours` | none | `machinery-configure.ts:416-417` | source-verified |
| Rock / breakdown | `harvest_field`, `repair_machine` | entries | `rockIngestionOutcome`, `rollBreakdown` | downtime, `outOfService` | Night repair completion | `readyTick`, `outOfService` | `MACHINE_BREAKDOWN` → `repair_machine` | `repairs`/`cash` | `harvest.ts:343-354`; `machinery-system.ts:219-248` | source-verified |
| Storm-damaged lay-up | `lay_up_machine` | machinery entry | no header storm damage | flood only | events Night | `floodSafe` | `FLOOD_ASSET_DAMAGE` | resale write-down | `infrastructure-assets.ts:343-537` | source-verified |
| Sale of already-sold header | `sell_machine`, `settle_machine_auction` | entries | machine removed / listing closed | no second post | — | inventory filtered | `UNKNOWN_MACHINE`/`AUCTION_CLOSED` | no double credit | `registry/machinery.ts:520-525`; `machinery-auction.ts:128-147` | source-verified |
| Grounded header used | `activate_work_order` | activation entry | checks bound machine only | — | scheduler verdict | `condition` | `MACHINE_OUT_OF_SERVICE` | none | `registry-work-order-activation.ts:113-128`; `machine-capability.ts:74-92` | source-verified |
| Lost lot credited twice | `sell_spot` | markets entry | settles by lot id | lot consumed once | — | `inventory` | lot-not-found code | no double sale | `engine/markets.ts#sellSpotLot` | source-verified |

## Full trace

1. **Public tool / schema.** All failures are reached through registered tools with closed schemas; rejection data carries `enablingTool`.
2. **Registration / availability.** Uniqueness asserted at `registry.ts:432-441`; `providerVisibleTools` excludes placeholders only; `availableToolsForState` applies phase/domain.
3. **Dispatcher.** `invokeToolCore` returns structured envelopes; three identical failing calls lock for the phase with `lockedUntilPhase` (`dispatcher.ts:936-964,1137-1152`).
4. **Handler.** Guards above run before mutation; `maybeActivateCropWorkOrder` deliberately queues failed activations (`registry-work-orders.ts:1517-1522`).
5. **Engine mutation.** Rejected calls return unchanged state; accepted repairs/sales mutate once; batch rollback via `session-snapshot.ts`.
6. **Scheduler / Night.** Scheduler repeats capability verdict; Night completes repairs and lays up machines.
7. **Persisted state + invariants.** `assertStateInvariants` enforces unique ids, bound machine/operator, ledger/cash equality and non-negative money (`state/invariants.ts:452-466,795-902`).
8. **Observation / alert.** `buildObservation` publishes enabling tools for breakdown, weather pause, proposed orders.
9. **Ledger / NAV.** No post on rejection; sold header removed from NAV machinery bucket.
10. **Evidence class.** Source-verified; no runtime probe.

## Finding links

F-04, F-05, F-07b, F-08a, F-08b, F-11. See `findings-and-fixes.md`.

**Stage verdict: Partially functional.**
