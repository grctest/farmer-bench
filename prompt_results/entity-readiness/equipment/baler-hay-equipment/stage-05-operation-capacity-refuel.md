# Stage 5 — Operation, capacity, buffers and refuel

Scope: field capacity, operator hours, tractor diesel, travel/attach time, bale/storage buffers, wet-windrow queueing. Seed/ruleset/horizon: fixed seed not executed; `standard`; 365 days. Runtime **not re-probed**.

## Verdict

- Overall stage verdict: **Partially functional** (source-verified).
- Technical support: fuel pricing and reserve logic are correct; capacity is caller-supplied rather than derived from the 1.5 m catalog baler, and a blocked wet bale still burns fuel and wears the machine.
- Economic result: 120¢/L + 15¢/L delivery with 2%/5% tiers and 5 L reserve are implemented; profitability not verifiable.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| Capacity from 1.5 m width and 75 hp governs acres/day | committed-artifact intent vs source | catalog width `equipment.json:390`; `createOperationWorkOrder` uses `numberArg(input,'implementWidthM',6)` and `speedKmh` default 6 (`tools/registry-work-orders.ts:316-326`), `planOperation` `engine/physics.ts:66-98` | **fail** (BALER-004) |
| Operator-hours and tractor diesel burn charged | source-verified | `schedule/index.ts:1577-1585` wear/fuel via `postWorkOrderCosts`; `workOrderFuelBurnL` `machinery-system.ts:432-455` | pass when tractor is bound |
| Diesel 120¢/L + 15¢/L, 2% at 500 L, 5% at 1,000 L, 5 L reserve | source-verified | `fuel-pricing.ts:4-23`; `FUEL_TANK_RESERVE_L` `machinery.ts:819`; `fuelBurnAgainstReserve` `:912-932` | pass |
| No phantom baler fuel | committed-artifact intent vs source | `fuelCapacityFor` returns null for implements (`machinery-system.ts:407-414`), but `fuelRateLPerHour` falls back to 12 L/h for a baler-kind machine bound directly (`:379-397`) | **partial** (BALER-014) |
| Travel 8 kph and attach time charged | source-verified | `SWITCH_TRAVEL_KMH = 8` `machinery.ts:436`; `checkMachineConfigure` `switchKm` `:514-521`; applied at `activation.ts:642-654` | pass |
| Bale/storage buffer respected (MAX_FORAGE_LOTS) | source-verified | `MAX_FORAGE_LOTS = 24` `forage.ts:117`; `baleForage` cap `:468-470` | partial: count cap, not capacity (BALER-010) |
| Wet windrow queues without consuming fuel | committed-artifact intent vs source | `baleForage` refuses `PREREQUISITE` `forage.ts:461-465`; completion emits notice but order is `complete` (`forage.ts:650-659`); scheduler already posted fuel/wear (`scheduler/index.ts:1577-1585`) | **fail** (BALER-019) |

## Full trace

- **Public tool/action + exact schema** — `start_work_order` / `manage_forage schedule` / `activate_work_order` with `implementWidthM`, `speedKmh`, `machineId`, `operatorId` (fallback keys in `tools/input-schema-fallbacks.json`); `refuel` `tools/registry/machinery-logistics.ts:182-230` with `litres`, `source`, `grade`, `machineId` [source-verified].
- **Registration / availability predicate** — `refuel` domain `machinery`, phase `M/A/E` (`:183-188`); no prerequisitePredicate requiring the machine to be owned [source-verified].
- **Handler** — `refuel` validates integer litres, `source ∈ {yard,pump}`, `grade ∈ {summer,winter}`, quotes `dieselQuoteCentsPerL` from catalog/macro/shock (`:193-225`); `orderYardFuel` handles bulk tiers and reserve [source-verified].
- **Engine mutation** — `refuelTank` `machinery.ts:318-324`; `withRecomputedResale`; tractor tank draw `fuelBurnAgainstReserve` `machinery-system.ts:253-258`; work-order fuel posting `scheduler/index.ts:1566-1585` [source-verified].
- **Scheduler / Night caller** — `runScheduler` `scheduler/index.ts:369-...`; Night machinery pass wear/fuel/breakdown `machinery-system.ts:160-260`; `advanceForageNight` `labor-system.ts:597` [source-verified].
- **Persisted state + invariants** — `MachineState.fuelTankL/fuelCapacityL/winterDiesel`; `ForageLotRecord` caps; `assertStateInvariants` safe-integer sweeps `invariants.ts:892-902` [source-verified].
- **Observation / alert** — `lowFuelReserveObservation`/`FUEL_RESERVE_LOW_ALERT_CODE` `machinery.ts:877-905`; `get_machinery_status` reports `usableFuelL`, `lowFuelReserve`, `setupHint` (`tools/registry/machinery.ts:260-275`); `applyFuelReserveNotices` `machinery-system.ts:300` [source-verified].
- **Ledger / NAV settlement** — work fuel debits `fuel`, wear debits `repairs`, both credit `cash` (`scheduler/index.ts:1212-1247`); delivered price uses `DIESEL_PRICE_CENTS_PER_L + FUEL_DELIVERY_FEE_CENTS_PER_L` with bulk tiers (`:1200-1209`); the Night tank draw uses `dieselQuoteCentsPerL`, a second price basis (BALER-014) [source-verified].
- **Exact source symbols** — `machineFuelBurnL`, `fuelBurnAgainstReserve`, `lowFuelReserveObservation`, `SWITCH_TRAVEL_KMH`, `FUEL_TANK_RESERVE_L` (`machinery.ts:971-995,912-932,889-905,436,819`); `postWorkOrderCosts` (`scheduler/index.ts:1212-1247`); `workOrderFuelBurnL`, `fuelRateLPerHour`, `fuelCapacityFor` (`machinery-system.ts:432-455,379-397,407-414`).
- **Evidence class** — [source-verified] code; [committed-artifact] intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | start/activate/refuel/status tools registered once [source-verified] |
| Reachable | Pass | fuel cash check and inventory reserve gates [source-verified] |
| Executed | Partially | fuel/wear post; wet-blocked bale still charges |
| Effective | Partially | tractor burn correct; capacity not derived from baler; phantom baler burn possible |
| Observable + recoverable | Pass | reserve notices and status readouts [source-verified] |
| Settled + durable | Pass | fuel/wear postings balanced once per progressed order [source-verified] |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

BALER-004 (High), BALER-010 (Medium), BALER-014 (Medium), BALER-019 (Medium). See `findings-and-fixes.md`.
