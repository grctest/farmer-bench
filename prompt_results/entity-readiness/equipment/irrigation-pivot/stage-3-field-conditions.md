# Stage 3 — Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Stage verdict: Partially functional.** The wear/fuel physics helpers exist with the specified constants and are called by the Night machinery pass, but they are generic to *any* bound machine and only fire when an irrigation order is active; there is no field-capacity/ET gate on the irrigation order itself [S].

## Evidence matrix

| Claim | Evidence class | Source / symbol | Result |
|---|---|---|---|
| `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` | source-verified | `engine/machinery.ts#applyMachineWear:175-198` (`baseWear = hours×wearFactor×0.1`, `min(5, baseWear×weatherMultiplier)`) | Pass |
| Cold wearFactor 2 vs warm 0.5 | source-verified | `machinery-system.ts:218` (`freezing ? COLD_WEAR_MULTIPLIER : 0.5`), `machinery.ts#COLD_WEAR_MULTIPLIER:83` | Pass |
| Mud/frozen wear and fuel multipliers | source-verified | `machinery.ts#weatherWearMultiplier:95-118`, `#terrainFuelUplift:121-140` (mud 0.85 fraction, frozen <2 °C) | Pass |
| `machineGrounded`/`GROUNDED_CONDITION` stops impossible operation | source-verified | `machinery.ts#GROUNDED_CONDITION:332`, `#machineGrounded:400-403`; `registry-work-order-activation.ts:116-128` | Pass |
| Pump fuel burn debited via `machineFuelBurnL` against its tank | source-verified | `machinery.ts#machineFuelBurnL:971-995`; `machinery-system.ts:192-203,253-258`; `fuelBurnAgainstReserve:912-932` | Pass (conditional) |
| Wet / waterlogged field gate on irrigation | source-verified | `water-rights.ts#checkIrrigationFeasibility:313-409` checks only water right, well capacity and burst; `irrigationWindowAdvice:501-513` is advisory | **Fail (IP-05)** |
| Frost/burst risk gates the pass | source-verified | burst gate exists (`pipeBurstIrrigationGate:698-712`) but no stamp writer (`applyBurstToField:650-659` unreferenced) | **Fail (IP-02)** |

## Full trace

- **Public tool/action + schema.** `irrigate_field` schema includes `mm`, `field_id`, `machine_id`, `trafficOverride` is available via `reorder_work_order` style keys but not advertised for `irrigate_field` [S]; `get_machinery_status` reports `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`, `usableFuelL`, `lowFuelReserve`, `freezing`, `freezingBasis` (`registry/machinery.ts:260-286`).
- **Registration/availability.** `machineryToolEntries` and `fieldWorkToolEntries` registered once in `TOOL_REGISTRY`; phase `M/A/E` for mutations, `*` for status.
- **Handler.** `irrigate_field` checks failed well/pump infrastructure (`field-work.ts:158-165`), water-right feasibility (`:169-186`) and setback warnings (`:190-247`); no soil-water/frost gate.
- **Engine mutation.** Field soil water updated in `applyIrrigateCompletion` (`:1060-1096`). Machine condition/engineHours updated in Night `machinery-system.ts:159-260` only for a progressed order. Fuel tank debited at `:253-258`; scheduler posts work-order fuel cost at `scheduler/index.ts:1566-1585`.
- **Scheduler/Night caller.** `runTick` (`engine/tick.ts:80-106`) runs systems then `assertStateInvariants`; machinery system on every phase, lay-up/cold exposure at night (`:301-314`).
- **Persisted state + invariants.** `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`, `condition`, `resaleValueCents` persist on `MachineState`; `invariants.ts:896-903` checks non-negative money.
- **Observation/alert.** `lowFuelReserveObservation`/`FUEL_RESERVE_LOW_ALERT_CODE` (`machinery.ts#lowFuelReserveObservation:889-905`); mud-work alert `machine:mud` (`observe-alerts.ts:940-946`); cold-start alert (`:921-930`).
- **Ledger/NAV settlement.** Energy cost posted in `applyIrrigateCompletion` (`:1127-1143`, `utilities` debit / `cash` credit); machine wear lowers resale via `withRecomputedResale` (`machinery.ts:286-298`).
- **Exact source symbols.** `engine/machinery.ts#applyMachineWear#weatherWearMultiplier#terrainFuelUplift#machineFuelBurnL#fuelBurnAgainstReserve#GROUNDED_CONDITION#machineGrounded`; `engine/machinery-system.ts#createMachinerySystem#workWeatherContext#fuelRateLPerHour#workOrderFuelBurnL`; `engine/water-rights.ts#checkIrrigationFeasibility#irrigationWindowAdvice`.

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass (only when bound/active) · Effective Partial · Observable Pass (generic) · Settled Pass · Repeatable Pass.

## Finding links

`IP-05`, `IP-02`, `IP-07`, `IP-01`. All **source-verified**.
