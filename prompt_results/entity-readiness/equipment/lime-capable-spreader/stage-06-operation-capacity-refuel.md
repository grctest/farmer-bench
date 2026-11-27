# Stage 06 — Operation, capacity, buffers and refuel (Lime-capable spreader)

**Verdict:** Partially functional (power-unit fuel only)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

Diesel economics and the 5 L reserve are source-verified; the implement itself has no tank.

The 7-day lead is stamped `availableYearIndex`/`availableDay` at buy (`registry/machinery.ts:1183-1187, 1266-1274`) and `machineDelivered` (`machinery.ts:566-575`) blocks early binding. Lime inventory is debited lot-by-lot in `applyLimeWorkOrder` (`crop-operations.ts:377-470`) and an over-reserved order throws. Diesel follows 120¢+15¢ and the 5 L reserve (`registry-work-order-activation.ts:943-970`; `machinery-system.ts:409-415`).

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
- **Entity identity:** `lime_capable_spreader` ('Lime-capable spreader'), spreader / T1, 75 hp, 12.2 m, (catalog publishes no ac/h), capabilities `fertilize`, crop scope (no crop scope published); prices 2,400,000¢ / 1,260,000¢ / 54,000¢ and 7 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

The 7-day lead is stamped `availableYearIndex`/`availableDay` at buy (`registry/machinery.ts:1183-1187, 1266-1274`) and `machineDelivered` (`machinery.ts:566-575`) blocks early binding. Lime inventory is debited lot-by-lot in `applyLimeWorkOrder` (`crop-operations.ts:377-470`) and an over-reserved order throws. Diesel follows 120¢+15¢ and the 5 L reserve (`registry-work-order-activation.ts:943-970`; `machinery-system.ts:409-415`).

## Findings for this stage

#### LIME-01 — The advertised 400 kg 'hopper capacity' is actually a weight stamp [High]

Evidence class: source-verified. `lime_spreader_kit.weightKg = 400` (`machinery.ts:972-977`) feeds `factoryOptionsAdjustments` and the planting-compaction/fuel-weight seams (`machinery.ts:1029-1039, 1048-1065`); no per-order lime tonnage cap reads it. `applyLimeWorkOrder` debits whatever `effectData.tonsPerAcre × order.acres` demands (`crop-operations.ts:390-419`), bounded only by on-hand inventory.

**Fix:** Add a `limeHopperCapacityKg` stamp on the kitted spreader and a `SPREADER_CAPACITY_EXCEEDED` refusal in the lime work-order path (`registry-work-orders.ts:513-524`), or retitle the option as ballast weight.

**Positive regression:** A 12.2 m pass requiring 500 kg with a 400 kg cap is refused with an enabling tool.

**Negative regression:** A 400 kg or smaller pass is accepted and debits the exact on-hand tonnes.

