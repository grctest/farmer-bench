# Stage 12 — Profit, invariants and repeatability

## Status

**Partially functional.** Invariants and scoring include both trucks, the
per-truck clocks are persisted independently, and the guard paths fail closed.
The required fixed-seed 365-day with/without comparison was **not run**, and
source arithmetic does not show the second truck paying for itself
(SGT-F-07); economic viability is therefore **not established**.

## Evidence matrix

| Requirement | Public tool / action | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol (evidence class) |
|---|---|---|---|---|---|---|---|---|---|
| 365-day with/without reconciliation | `buy_machine` / `lease_machine` / `haul_load` / `sell_machine` | not run | — | — | — | — | — | — | **not runtime-probed** |
| Kit identity, acquisition, pricing | see stage 1 | — | — | — | — | — | — | — | source-verified |
| Per-truck hours/km/condition service clocks persist | `schedule_maintenance`, `repair_machine`, `get_machinery_status` | per-machine state fields; no per-year reset (except lay-up protection) | handlers | `engineHours`, `odometerKm`, `condition`, `lastServiceEngineHours`, `calibrationDays`, `repairResumeWorkOrderIds` are per machine | `applyMachineOdometer` every tick; `runScheduledMaintenance` at Night | invariants validate machine seams/ids/values; two ids allowed | status per machine | — | `engine/machinery.ts#machineHoursUntilService`, `engine/machinery-system.ts#applyMachineOdometer` (source-verified) |
| Repeat second season independent clocks | — | same fields remain on the same machine across year boundary; lay-up protection year is `yearIndex + 1` | — | — | — | invariant hub is called at every validated tick and snapshot read | — | — | `engine/machinery-system.ts#applyMachineLayUp`, `engine/state/invariants.ts#assertStateInvariants` (source-verified) |
| Guard paths fail safely | see stage 11 | — | — | — | — | — | — | — | source-verified |
| Invariants include both assets | — | `assertStateInvariants` validates unique machine ids among the id collections, machine seams, and non-negative resale/purchase; `dispatcher.ts` calls it on post-invoke state | — | — | `runTick` at Night; `endPhase` validates on night close | `state.machinery.machines` all checked | — | — | `engine/state/invariants.ts#assertStateInvariants`, `runner/dispatcher.ts` line 1660 (source-verified) |
| Scoring includes both assets and costs | — | `scoreFarmRun` machinery = sum of `machine.resaleValueCents`; forced liquidation `machinery: 0.75` haircut; equipment purchase/repair/lay-up post to cost accounts | — | — | — | — | — | `NavBreakdown.machinery` | `engine/scoring.ts#scoreFarmRun`, `#FORCED_LIQUIDATION_HAIRCUTS` (source-verified) |

## Source-derived economics (no runtime probe)

| Item | Value / basis | Source |
|---|---|---|
| Payload per load | 892 bu (25 t × 2,000 / 56); 803 bu Feb–Apr | `engine/freight.ts#TRUCK_CAPACITY_BU`, `#DEFAULT_BUSHEL_WEIGHT_LB` |
| Freight per load (18 km) | 18 × 185 = 3,330¢ | `engine/freight.ts#PROVISIONAL_FREIGHT_CENTS_PER_KM` |
| Fuel per load (18 km) | 18 × 0.35 = 6.3 L → 756¢ at 120¢/L (before tiers/tax) | `engine/machinery.ts#dieselQuoteCentsPerL`, `#machineFuelBurnL`; live path uses field-plan distance (SGT-F-03) |
| New purchase | 4,500,000¢ = in freight terms ~1,352 loads | catalog row |
| Used purchase | 2,362,500¢; NAV drops to 978,750¢ → 1,383,750¢ write-down (SGT-F-04) | `buy_machine` + `realisticResaleValueCents` |
| Lease | 101,250¢/mo × 12 = 1,215,000¢/yr | `lease_machine` |
| Winter lay-up | 8,500¢ per truck; automatic in freezing season (both trucks) | `applyMachineLayUp` |
| Fixed costs per year | 100 h service quote (condition-gain-based), repairs, calibration; plus doubled fuel | `machineMaintenanceCostCents`, `repair_machine` |

Because owning the truck does not remove the freight line (SGT-F-07) and the
extra load capacity is the only revenue-side effect, a fixed-seed 365-day run
comparing the farm with and without `grain_truck_second` is required to decide
profitability. The baseline also has no explicit harvest hauling deadline that a
second truck would relieve in source; this needs to be measured in the probe.

## Technical vs economic result

- **Technical support:** present at source for identity, acquisition, binding,
  gates, wear/service/repair/lay-up, resale and scoring; partial on queue
  settlement (SGT-F-01), route fuel (SGT-F-03), trailer config (SGT-F-06),
  capabilities (SGT-F-05) and contractor fallback (SGT-F-02).
- **Economic viability:** **not established.** Without a run we cannot claim the
  second truck earns its keep; source arithmetic flags the used write-down and
  the freight double-charge as factors against it.

## Findings

- **SGT-F-07 (Medium):** freight is charged on owned hauling, removing the
  direct freight saving.
- Economic viability remains **not verifiable** without the fixed-seed probe.

## Assessment

Invariants, scoring and per-truck persistence are implemented and consistent.
The parallelisation claim is technically plausible (two truck slots, two active
loads, independent state) but its economic payoff is unproven.
