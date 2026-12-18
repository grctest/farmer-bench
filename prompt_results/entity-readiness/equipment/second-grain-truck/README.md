# The second grain truck (`grain_truck_second`) — entity readiness audit

**Overall verdict: Partially functional.** Technical support is strong; economic viability is not established.

| Result | Summary |
|---|---|
| Technical support | `grain_truck_second` is a distinct catalog/fleet ID handled generically as a `kind: 'truck'` with the `grain_truck` ID prefix. Wear, service, breakdown, repair, lay-up, cold exposure, refuel, compliance gates, resale/auction and NAV all run per `machineId`, and two trucks can bind two distinct haul orders in one tick. Every stage has a live registry entry, handler, engine mutation, Night caller, observation and ledger path. |
| Economic viability | Not established. No fixed-seed 365-day dispatcher run was executed (runtime re-probe forbidden), so the with/without parallelisation comparison is source arithmetic only. Three known economic caveats remain open in current source: used-truck NAV is minted far below cash paid, an owner-operated haul pays both contractor freight and its own diesel, and elevator queue-idle cost is disclosed at haul time but only posted at `settle_elevator`. |

**Persona / evidence basis.** AI agent running a 365-day season, four phases/day, fixed seed recorded as *not re-probed* (no runtime dispatcher probe authorized). Opening scenario: benchmark default (10,000,000¢ cash — `src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS`, line 82), so a 4,500,000¢ new or 2,362,500¢ used unit is reachable. Horizon: 1 tick = one phase; a 7-day lead on a new truck fits inside one year. Ruleset: default. Evidence classes used: **source-verified** for registry/handler/engine/constants; **committed-artifact** for catalog rows; **historical** for prior-audit IDs; **runtime-probed** for nothing.

One machine entity: `grain_truck_second`, name `Second grain truck`, tier T1, 80 kph, 0.35 L/km, 300 L tank, 25-short-ton payload, capabilities `haul`/`unload_grain`/`transport_machine`, 7-day lead (`src/farmbench/catalog/data/equipment.json`, lines 277–302). It is absent from `starting_fleet` (only `grain_truck_25t` starts, line 1039), so the farm can own exactly one first and one second truck — `duplicateEquipmentAcquisition` (`src/farmbench/tools/registry/machinery.ts`, lines 593–600) refuses a third of the same `equipmentId`.

**Finding counts:** Critical 0 · High 0 · Medium 3 · Low 5. (One prior finding, TR2-SHARED-BOTTLENECK, is recast/resolved — see `verification.md#Resolved since prior audit`.)

## Stage index

| # | Stage document | Verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Partially functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Partially functional |
| 5 | [Operation, capacity, buffers and refuelling](05-operation-capacity-refuel.md) | Partially functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Partially functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with the enterprise it serves](09-enterprise-interaction.md) | Partially functional |
| 10 | [Resale, auction and NAV value](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes and paired regression scenarios.
- [verification.md](verification.md) — evidence classes, sources inspected, resolved-since-prior-audit section, probes and limits.
