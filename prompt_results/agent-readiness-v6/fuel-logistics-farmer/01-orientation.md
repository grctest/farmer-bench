# Stage 1 — Orientation

Persona: fuel quartermaster. Goal: arrive at a work window knowing machine
tanks, usable fuel, yard diesel, pending deliveries, burn demand and active
fuel shocks.

Context: source-only pass, no seed bound. Defaults from source: opening
`standard`, `rulesetId: realism_v1`, 365-day crop year, 4 phases/day
(`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`,
`#PHASES_PER_DAY`; `src/farmbench/engine/run-config.ts#realism_v1`).

## Tool surface checked

| Tool | Phase | Domain | Role |
|---|---|---|---|
| `get_machinery_status` | `*` | `machinery` | per-machine `fuelTankL`, `fuelCapacityL`, `usableFuelL`, `lowFuelReserve`, `winterDiesel`, `coldStartRiskPct`, `pumpRateLPerHour` |
| `get_input_market` | `*` | `markets` | diesel `unitPriceCents`, `priceMultiplier`, `bulkDiscounts`, `rationingPct`, `available`, `etaTick` |
| `get_supply_shocks` | `*` | `supply_shocks` | active shock records and rationing/price context |
| `get_action_capacity` | `*` | `scheduler` | phase capacity, crew, machines, queue depth |
| `get_observation` | `*` | `observe` | structured `fuel` block (yard, machines, pending, tier ladder) and `workWindow` |
| `get_inventory` | `*` | `observe` | raw yard diesel lots incl. `fuelGrade` and storage structure |

## Evidence matrix

| Gate | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | All six tools are single registry entries; `get_machinery_status` at order 43, `get_input_market` at order 74, `get_supply_shocks` at 118, `get_action_capacity` in scheduler registry; no duplicates (registry throws on duplicate name) | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/tools/registry/markets.ts`; `src/farmbench/tools/registry/advanced-systems.ts`; `src/farmbench/tools/registry/scheduler.ts`; `src/farmbench/tools/registry.ts#TOOL_BY_NAME` | source-verified |
| Reachable | `get_machinery_status`, `get_input_market`, `get_supply_shocks`, `get_action_capacity`, `get_observation` all declare `phase: '*'`, no `available`/`prerequisite` gate blocks them | same entries; `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | Handlers read persisted state only; no caller-supplied inputs drive quotes or fuel counts | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`; `src/farmbench/engine/machinery.ts#lowFuelReserveObservation` | source-verified |
| Effective | `observation.fuel` publishes `yardDieselL`, `yardCapacityL`, per-machine reserve rows, `lowReserveCount`, `pendingDeliveries`, `quoteCentsPerL`, `deliveryFeeCentsPerL`, `elevatorPumpPremiumCentsPerL`, `bulkTiers`, `enablingTool: 'refuel'`; `observation.logistics` publishes `pendingInputs` (see gap) | `src/farmbench/engine/observe.ts#buildObservation` (fuel block ~386, logistics ~460) | source-verified |
| Observable | `observation.workWindow` is derived from `assessWorkWindow`; low-reserve and gelling alerts name `refuel` | `src/farmbench/engine/observe.ts` (~3297 `workWindow`); `src/farmbench/engine/observe-alerts.ts` (`FUEL_RESERVE_LOW: 'refuel'`); `src/farmbench/engine/machinery-system.ts#applyFuelReserveNotices` | source-verified |
| Settled / durable | Observations are projections of persisted state; no mutation; see Stage 7 for NAV | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Repeatable | Read path is phase-independent, so it works every phase and every year | `src/farmbench/tools/registry.ts#toolsForPhase` | source-verified |

## Orientation gaps found (source-verified)

1. **`get_action_capacity` does not publish the `governingConstraint` readout.**
   `src/farmbench/engine/scheduler/capacity.ts#capacityTruthView` and
   `#governingConstraintForWorkOrder` can map `FUEL_EMPTY`/`FUEL_REQUIRED`/
   `COLD_START_REFUSED` to `kind: 'fuel-buffer'`, but no public tool calls
   `capacityTruthView` (only internal `choreReserveHours` uses it). The docs
   (`lat.md/scheduler.md` "Capacity") claim the UI reads that label. An agent
   must infer the fuel constraint from `get_machinery_status` after a pause.
2. **`get_machinery_status` omits yard diesel and pending deliveries.** Those
   live in `get_observation.fuel` and `get_inventory`, so the persona must
   cross-call to orient. Orientation is still possible, but the "status" tool is
   not self-contained for fuel logistics.
3. **`observation.logistics.pendingInputs` never counts `input_delivery`.**
   The filter uses the obsolete literal `'input_order'` (only `'input_delivery'`
   and `'fuel_delivery'` exist). The top-level `observation.pendingInputs`
   (built in `observe-views.ts`) is correct; the `logistics` count is wrong.
4. **`get_input_market` in-transit/ETA read is `input_delivery`-only.**
   `inputMarketQuote` filters only `kind === 'input_delivery'`, so a
   `refuel`-scheduled `fuel_delivery` does not appear in the diesel product's
   `inTransit` or `etaTick`.

## Verdict for this stage

**Partially functional** (source-verified). All required orientation facts are
reachable through the combined public surface, but the dedicated capacity
constraint readout is disconnected and pending fuel visibility is split across
three tools with one wrong kind literal.

### Post-remediation status (2026-12-31)

**Fully functional.** `get_action_capacity` publishes per-order
`governingConstraints` (fuel-buffer names `enablingTool: 'refuel'`) and a
`fuelBuffer` summary (F-04); `get_machinery_status` publishes `yardDieselL`,
`yardCapacityL`, `pendingDeliveries` and `dieselQuoteCentsPerL` (F-11);
`get_input_market` counts `fuel_delivery` in-transit rows (F-07); and
`observation.v6.logistics.pendingInputs` filters `input_delivery` (F-08).
