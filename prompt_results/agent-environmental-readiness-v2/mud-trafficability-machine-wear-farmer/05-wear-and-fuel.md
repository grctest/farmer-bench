# Stage 5 — Wear and fuel

Question: does muddy or frozen work add real wear and fuel burn?

## What works

- **source-verified** `src/farmbench/engine/machinery.ts#weatherWearMultiplier`
  (`machinery.ts:179-202`) now derives wear from the worked soil, not just an override
  flag: mud (`waterFraction ≥ MUD_WEAR_WATER_FRACTION` 0.85) applies 2.5×, frozen
  (temperature < 2 °C) 1.6×, and a forced pass multiplies by 1.5. `terrainFuelUplift`
  (`:205-224`) adds 0.15 mud / 0.05 frozen / 0.1 forced fuel share.
- **source-verified** the machinery tick builds that context for every operating order
  (`machinery-system.ts:159-202, 360-366`) and passes it into `applyMachineWear`
  (`:497, 518`); the fuel side consumes the same uplift (`:385-408`,
  `workOrderFuelBurnL` `:873-923`). `COLD_WEAR_MULTIPLIER` (4) is exported and applied in
  freezing conditions (`machinery.ts:167`, `machinery-system.ts:438-440`).
- **source-verified** `applyMachineWear` records `mudWorkHours` and
  `weatherWearDeltaPct` when the weather multiplier exceeds 1 (`machinery.ts:286-293`),
  and both are published by `get_machinery_status`
  (`tools/registry/machinery.ts:778-779`) and the environmental observation
  (`observe-views.ts:2809`).
- **source-verified** fuel uplift reaches the ledger through `postWorkOrderCosts`
  (`scheduler/index.ts:2553-2577, 2127-2204`), and its reversal is once-keyed
  (`reverseWorkOrderCosts`, `:2043-2079`).

## Gaps

- **source-verified (carried, F4)** the uplift constants remain private: `MUD_FUEL_UPLIFT`,
  `FROZEN_FUEL_UPLIFT`, `FORCED_WORK_WEAR_MULTIPLIER`, `MUD_WEAR_MULTIPLIER`,
  `FROZEN_WEAR_MULTIPLIER`, `MUD_WEAR_WATER_FRACTION` are all module-private
  (`machinery.ts:158-175`); only `COLD_WEAR_MULTIPLIER` is exported. No readout quotes the
  expected extra litres/wear/cents before an agent chooses to force a pass.
- **source-verified** the cash wear posting and the physical wear use different context:
  `postWorkOrderCosts` only builds a weather context when the order is forced
  (`scheduler/index.ts:2553`), while `applyMachineWear` always applies the soil multiplier
  (`machinery-system.ts:360-366`). A pass on trafficable-but-wet ground therefore loses
  extra condition without the matching ledger cost.
- **source-verified** the wear model's wetness input is `waterMm/fieldCapacityMm`
  (`machinery-system.ts:185-191`; `forcedWorkWeatherContext` `scheduler/index.ts:2020-2026`),
  not the trafficability PAW/WFPS test. For loam it triggers mud wear at 170 mm while the
  gate blocks at 182 mm, so the two systems disagree about what "mud" is (see
  [02-trafficability.md](02-trafficability.md)).
- **source-verified** `MachineWeatherContext.trafficabilityReason` is populated
  (`machinery-system.ts:197-199`) but never read by any consumer (`machinery.ts:179-224`);
  `appliedWearMultiplier` is written (`machinery-system.ts:499, 523`) but has no reader.
- **source-verified** `mudWorkHours` increments for *any* weather multiplier above 1,
  including frozen-only and forced-only work (`machinery.ts:286-293`), and
  `weatherWearDeltaPct` is `(wearPoints − baseWear) × 10,000` (`:291`) — a condition-point
  delta in hundredths-of-a-percent units, not a percentage as named.
- **source-verified** `applyMachineWear` caps wear at 5 condition points per call
  (`machinery.ts:276-279`). With COLD_WEAR 4 × frozen 1.6 × forced 1.5 = 9.6, the cap binds
  for ordinary multi-hour passes, so worse conditions stop costing more.
- **source-verified, adjacent to the lens** one pass is settled twice on different
  channels: `postWorkOrderCosts` books a `repairs` cash expense for wear hours
  (`scheduler/index.ts:2159-2196`) while `applyMachineWear` lowers the machine's condition
  for the same hours (`machinery-system.ts:497, 518`); and fuel is expensed both at yard
  refuel (`fuel_expense`/`inventory`, `machinery-logistics.ts:1079-1097`) and again at burn
  (`fuel`/`inventory`, `machinery.ts:1345-1375` via `scheduler/index.ts:2146-2196`) while
  the tank is drawn separately (`machinery-system.ts:402-408`). No reconciliation between
  the channels was found; this is static evidence only and would need a replay probe.

## Fix

- Export the uplift constants and publish them (with a projected extra-litres/wear quote)
  on `get_action_capacity` and `get_field_status`.
- Pass the same soil-derived `MachineWeatherContext` into the scheduler's wear posting for
  every pass, not only forced ones.
- Use the shared wetness authority for both the gate and the wear model.
- Remove `trafficabilityReason`/`appliedWearMultiplier` or consume them; rename
  `mudWorkHours` to a mud/frozen split and fix the percent scaling.
- Reconcile cash wear with condition wear and refuel expense with burn expense.
