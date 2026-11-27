# Stage 06 — Operation, capacity, buffers and refuel (Forage cutter/mower)

**Verdict:** Partially functional (power-unit fuel only)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

Diesel economics and the 5 L reserve are source-verified; the implement itself has no tank.

No grain tank; the forage lot is the buffer. `storageCapacityAvailable` gates bale intake (`src/farmbench/engine/forage.ts:736-760`) and refuses with an actionable code while leaving the windrow intact; it is NOT a mow-order preflight (finding FORAGE-01). Diesel is tractor-mediated with the 5 L reserve (`registry-work-order-activation.ts:943-970`).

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
- **Entity identity:** `forage_cutter` ('Forage cutter/mower'), mower / T1, 75 hp, 4.6 m, 5.5 ac/h, capabilities `harvest`, `terminate_cover`, `mow_forage`, `rake_forage`, crop scope `[alfalfa, cover_mix]`; prices 1,200,000¢ / 630,000¢ / 27,000¢ and 7 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

No grain tank; the forage lot is the buffer. `storageCapacityAvailable` gates bale intake (`src/farmbench/engine/forage.ts:736-760`) and refuses with an actionable code while leaving the windrow intact; it is NOT a mow-order preflight (finding FORAGE-01). Diesel is tractor-mediated with the 5 L reserve (`registry-work-order-activation.ts:943-970`).

## Findings for this stage

#### FORAGE-01 — Full storage blocks bale intake, not the mow/rake order [Medium]

Evidence class: source-verified. `storageCapacityAvailable` is consulted in `baleForage` (`forage.ts:736-760`), after the cut has been made. `createOperationWorkOrder` for `mow_forage`/`rake_forage` (`registry-work-order-forage.ts:28-180`) has no storage preflight, so an agent with no capacity can still cut a windrow that it cannot bale.

**Fix:** Add a `storageCapacityAvailable` preflight to the forage work-order path that refuses with `STORAGE_FULL` + enabling tool when no lot can be accepted.

**Positive regression:** A full barn refuses the mow order before attach/fuel; a freed bin allows it.

**Negative regression:** A refused order leaves the standing crop and windrow untouched.

