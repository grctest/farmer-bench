# Stage 06 — Operation, capacity, buffers and refuel (Potato planter (4-row))

**Verdict:** Partially functional (power-unit fuel only)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

Diesel economics and the 5 L reserve are source-verified; the implement itself has no tank.

Seed inventory is consumed by `plan_crop` (`registry-work-order-planting.ts:333-378`); a short on-hand quantity is refused rather than silently planted. Diesel is tractor-mediated with 120¢+15¢ and the 5 L reserve (`registry-work-order-activation.ts:943-970`).

## Evidence matrix

| Gate | Evidence class | Exact source symbol | Observation | Verdict |
|---|---|---|---|---|
| Exposed | source-verified | fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L/FUEL_BULK_DISCOUNT_TIERS/FUEL_DELIVERY_FEE_CENTS_PER_L; machinery.ts:1099-1110 | 120¢+15¢; 2% at 500 L, 5% at 1000 L; no stacking. | Pass |
| Executed | source-verified | machinery.ts#machineFuelBurnL (1280-1304), #fuelBurnAgainstReserve (1221-1241) | 5 L floor enforced; burn draws only usable litres. | Pass |
| Reachable / recoverable | source-verified | registry-work-order-activation.ts:943-970; machinery-system.ts:409-415, 466-477 | Pre-flight `FUEL_RESERVE_INSUFFICIENT` and mid-order `machine refuel — tank dry` pause with enabling tool. | Pass |
| Effective | source-verified | scheduler/index.ts:945-948 | Condition, service clock and weather scale hours/progress; partial work stops at stored boundary. | Pass |
| Buffer | source-verified | machinery.ts:1121; equipment.json fuel_capacity_l: null | Reserve applies to the power unit; implement has no tank of its own. | Fail (COMMON-07) |

## Complete trace (registry → dispatcher → engine → Night → observation → ledger → invariants)

- **Public tool / action / schema:** `buy_machine` (`buy`), `lease_machine` (`lease`), `sell_machine` (`sell`), `configure_machine` (`configure`), `repair_machine` (`repair`), `schedule_maintenance`, `lay_up_machine`/`unlay_machine`/`refuel` (`machinery-logistics.ts`), `get_machinery_status` (`status`), plus the entity's work-order tool. Schemas are closed generated fallbacks published by `exportToolSchemas` (`tools/registry.ts:802-820`).
- **Registration / availability:** `TOOL_REGISTRY` (`tools/registry.ts:578-620`), unique-name assertion (633-640), `availableToolsForState` (714-734), `providerVisibleTools` (736-738). Machinery tools have no active-domain prerequisite.
- **Handler → engine mutation:** `invokeToolCore` validates args (`tool-validation.ts`), normalises keys (`registry-types.ts#normalizeToolArgKeys`), then calls `tool.invoke` (`runner/dispatcher.ts:1420-1440`); engine writes are listed per stage above.
- **Scheduler / Night caller:** `createMachinerySystem` (`machinery-system.ts:217-560`) runs on every tick; Night branches at 515-529 call maintenance, lay-up, cold exposure and delivery passes. Work orders execute through `engine/scheduler/index.ts`.
- **Persisted state / invariants:** `FarmState.machinery.machines`, `workOrders`, `fields`, `inventory`, `ledger`; `assertStateInvariants` via `effects.ts:115` and `tick.ts:103`.
- **Observation / alert:** `buildObservation` (`observe.ts:2280`), `get_machinery_status` (`registry/machinery.ts:694-858`), `noticeEnablingTool` (`observe-alerts.ts`).
- **Ledger / NAV settlement:** `postLedgerEntry` (`ledger.ts:141`), `applyEffects` (`effects.ts`), `scoreFarmRun` machinery bucket (`scoring.ts:549-550`, 661-706).
- **Entity identity:** `potato_planter_4row` ('Potato planter (4-row)'), planter / T2, 150 hp, 3 m, 3 ac/h, capabilities `plant`, crop scope `[potato]`; prices 2,600,000¢ / 1,365,000¢ / 58,500¢ and 28 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

Seed inventory is consumed by `plan_crop` (`registry-work-order-planting.ts:333-378`); a short on-hand quantity is refused rather than silently planted. Diesel is tractor-mediated with 120¢+15¢ and the 5 L reserve (`registry-work-order-activation.ts:943-970`).

## Findings for this stage

#### PLANTER-01 — Published order rate is catalog ac/h; condition scaling is applied later by the scheduler [Low]

Evidence class: source-verified. `createOperationWorkOrder` pins `areaRateAcH` from `catalog acres_per_hour` (`registry-work-orders.ts:760-766`); the live condition rate factor is applied at progress time (`scheduler/index.ts:945-948`) and in `machinePhysicsForOrder` (`crop-operations.ts:185`). Both are source-verified, but the order's advertised rate does not show the worn value.

**Fix:** Expose `effectiveRateAcH = catalogRate × machineWorkRateFactor(condition)` in `get_machinery_status` or the work-order view.

**Positive regression:** A used 58-condition planter advertises the factored rate and the order completes at that rate.

**Negative regression:** A 100-condition planter advertises exactly 3 ac/h.

