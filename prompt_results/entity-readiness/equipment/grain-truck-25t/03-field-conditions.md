# Stage 3 — Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Stage verdict: Fully functional**
Evidence: **source-verified**. No runtime probe.

## Evidence matrix

| # | Claim | Exact source symbol | Result | Class |
|---|---|---|---|---|
| 3.1 | Dry/firm inside tank radius is the best case | `machinery.ts#weatherWearMultiplier#179-202` returns 1 with no adverse context; `catalogFuelStamp` fills 300 L (`tools/registry/machinery.ts#153-173`) | Pass | source-verified |
| 3.2 | Mud water fraction ≥0.85 → wear ×2.5; frozen <2 °C → ×1.6; forced override ×1.5 | `machinery.ts#MUD_WEAR_WATER_FRACTION=0.85#159`, `#FROZEN_WORK_TEMPERATURE_C=2#161`, `#MUD_WEAR_MULTIPLIER=2.5#163`, `#FROZEN_WEAR_MULTIPLIER=1.6#165`, `#FORCED_WORK_WEAR_MULTIPLIER=1.5#173` | Pass | source-verified |
| 3.3 | `applyMachineWear` = `min(5, hours × wearFactor × 0.1 × weatherMultiplier)` | `machinery.ts#applyMachineWear#265-295` (`wearPoints#276-279`) | Pass (plus overload uplift) | source-verified |
| 3.4 | Cold-season `wearFactor` 4 vs warm 0.5 | `machinery.ts#COLD_WEAR_MULTIPLIER=4#167`; `machinery-system.ts#438-440` `(freezing ? 4 : 0.5) × (1 + fuelQualityUplift)` | Pass | source-verified |
| 3.5 | `machineGrounded`/`GROUNDED_CONDITION=40` stops impossible travel | `machinery.ts#GROUNDED_CONDITION#651`, `#machineGrounded#722-724`, `#machineWorkRateFactor#375-382` returns 0 below 40; `machinery-system.ts#541-552` pauses bound orders | Pass | source-verified |
| 3.6 | Fuel debited from distance at 0.35 L/km against the tank | `equipment.json#261` rate; `machinery-system.ts#roadHaulBurnL#792-827` (`distanceKm × rate × loads`), `#fuelBurnAgainstReserve#1493-1513` and 5 L reserve `#FUEL_TANK_RESERVE_L#1400` | Pass (one-way distance caveat: TR-DIST-FUEL) | source-verified |

## Complete trace

- **Public tool / action + schema.** No weather-specific truck tool; conditions enter through the field/work-order arguments (`trafficOverride`) and the live weather seam. Observability: `get_machinery_status` (`machinery`, `status`, `*`) publishes `mudWorkHours`, `weatherWearDeltaPct`, `freezing`, `freezingBasis`, `appliedWearMultiplier` (stamped by `machinery-system.ts#522-524`), `fuelTankL`, `usableFuelL`, `lowFuelReserve`; `refuel` (`machinery`, `refuel`, `M/A/E`).
- **Registration and availability.** `get_machinery_status` and `refuel` each single-registered, admitted and phase-eligible; weather/soil context is engine-derived (`workWeatherContext`) from `state.climate` + seed, not caller-supplied.
- **Handler.** Work-order progress handler in `machinery-system.ts#createMachinerySystem` computes `terrainUplift = terrainFuelUplift(weather)` (`#385`), `weather` passed to `applyMachineWear` (`#497, #518`), and `wearFactor` from the freeze flag (`#438-440`). Road hauls use `roadHaulBurnL` (`#395-408`).
- **Engine mutation.** `applyMachineWear` writes condition (floored 0), engine hours, recomputed resale, `mudWorkHours`, `weatherWearDeltaPct`; `fuelBurnAgainstReserve` writes `fuelTankL` down to the 5 L floor and flags `dry`/`lowReserve` (`machinery.ts#1493-1513`).
- **Scheduler / Night caller.** Machinery system runs every tick; `applyMachineOdometer` every phase (`machinery-system.ts#669-671`); Night adds cold exposure (`#678`) and lay-up (`#677`); breakdown roll uses `machineBreakdownProbability` (`#423-437`).
- **Persisted state and invariants.** `machine.condition`, `engineHours`, `resaleValueCents`, `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`, `appliedWearMultiplier`, `coldStartRiskPct`; post-invoke/post-tick `assertStateInvariants`; safe-integer resale checked (`invariants.ts#1568-1577`).
- **Observation / alert.** `FUEL_RESERVE_LOW` notice from `lowFuelReserveObservation` (`machinery.ts#1458-1485`, `machinery-system.ts#2311-2336`) enables `refuel`; `MACHINE_GROUNDED` notice enables `repair_machine`/`schedule_maintenance` (`machinery-system.ts#640-648`).
- **Ledger / NAV settlement.** Wear changes condition → `withRecomputedResale` recomputes resale on the stable full-condition basis (`machinery.ts#561-574`), which `scoring.ts#780-783` sums into NAV. No cash posts for terrain wear itself; fuel cash posts through refuel/fuel expense paths.
- **Exact source symbols.** `engine/machinery.ts#158-175, #179-202, #265-295, #375-382, #651, #722-724, #1400, #1493-1513, #1552-1583`; `engine/machinery-system.ts#273-529, #792-827, #2311-2336`; `catalog/data/equipment.json#261, #274`; `tools/registry/machinery.ts#153-173, #638-824`.
- **Evidence class.** source-verified throughout.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable ✓ · Settled ✓ · Repeatable ✓ (source-level). The only cost-side caveat is the one-way distance basis recorded as TR-DIST-FUEL in stage 5.

Back to the [pack index](README.md).
