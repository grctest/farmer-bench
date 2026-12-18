# Stage 6 — Mitigation

Question: can the agent warm, refuel or avoid cold starts, and does it change outcomes?

## What works

- **source-verified** winter diesel is now reachable through the public surface: `refuel` with
  `source: 'pump'` and `grade: 'winter'` stamps `winterDiesel: true` and clears
  `coldStartRiskPct` (`machinery-logistics.ts:796-958`). The `refuel` provider schema carries
  `grade`, `source`, `litres` and `machineId` (`input-schema-fallbacks.json`).
- **source-verified** lay-up is a real state change: `lay_up_machine` posts an 8,500-cent storage
  charge and stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, a shed id and (for
  sprayers) a drained/segregated `sprayerLayUp` (`machinery-logistics.ts:1517-1745`); the Night
  pass also lays up idle machines automatically during its calendar freeze window
  (`machinery-system.ts:2442-2565`). `unlay_machine` and `draw_machine_from_layup` reverse it
  (`machinery-logistics.ts:1751-1958`).
- **source-verified** avoidance is real: frozen-ground orders pause (`machinery-system.ts:531-540`),
  the binding gate refuses cold starts (`machine-capability.ts:270-289`), and `refuel` /
  `lay_up_machine` are priced, settled actions.
- **source-verified** winter diesel changes outcomes: it zeroes start risk, halves cold-soak loss
  and lifts the binding refusal.

## Gaps

- **source-verified** no warm-up / heated-shed / block-heater action exists anywhere in the
  registry. The only mitigations are fuel grade, lay-up and avoidance.
- **source-verified** winter grade is only sold at the elevator pump. Yard deliveries are always
  stamped `fuelGrade: 'summer'` (`machinery-system.ts:1182-1190`), no code ever creates a
  winter-grade lot, and diesel bought through `order_input` arrives *ungraded*
  (`input-market.ts:1099-1113`) — which `refuel` refuses, while the suggested `get_inventory` does
  not project `fuelGrade`. `stampMachineFuelQuality` (`machinery.ts:2238-2254`) is never called, so
  the agent can neither inspect nor fix yard grade.
- **source-verified** no winter blend premium is priced: the pump path charges
  `dieselCentsPerL + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (20 ¢/L) for either grade
  (`machinery-logistics.ts:918-920`). The 20 ¢/L is a pump premium, not a winter cost.
- **source-verified (regression)** a full tank cannot change grade. `refuel` returns `TANK_FULL`
  with "a full tank cannot take a fuel load; burn fuel before switching grade" when
  `space <= 0` (`machinery-logistics.ts:902-916`). In freezing weather the binding gate refuses
  work (`COLD_START_REFUSED`) with `enablingTool: 'refuel'`, and there is no drain/siphon tool, so
  a full-tank machine is locked: it cannot work, cannot refuel, cannot drain. The uncommitted
  remediation *removed* a `winterSwap` branch that HEAD had (`git diff
  src/farmbench/tools/registry/machinery-logistics.ts`, hunk at the `TANK_FULL` check), which had
  let a winter request swap a full tank in place.
- **source-verified** `lay_up_machine` advertises `daysUntilFreeze` and `fuelLitres` in its
  hand-written schema (`machinery-logistics.ts:1526-1538`) but the handler reads neither; both are
  silently discarded. They are listed in `TOOL_ARG_KEYS_BY_NAME` for `lay_up_machine`, so the
  ignored-argument policy treats them as honoured and does not reject them.
- **source-verified** `winterDiesel` is never cleared seasonally: there is no thaw/spring writer
  except a later refuel with summer fuel. A machine can run all summer with a winter stamp.
- **source-verified** the winterisation advisory (`machineWinterisationDue` /
  `publishCalibrationReadinessAdvisories`) is unreachable in live runs: `createMachinerySystem` is
  called with only `{ equipment }` (`systems.ts:189-192`), so neither
  `machineWinterisationGateEnabled` nor `partsLeadTimeSettlementEnabled` is ever set. The helper
  also counts tankless machines as "due" because it filters only on `winterDiesel`.
- **source-verified** the auto lay-up branch is dead-coded: `const automatic = true`
  (`machinery-system.ts:2443`) makes the `layUpRequested` branch unreachable, and nothing ever sets
  `layUpRequested: true`.

## Fix

- Add a `warm_machine` action (block heater / heated shed) priced per machine-hour that removes the
  cold-start uplift for the next N hours, or a heated-shed structure effect.
- Let bulk fuel carry a winter grade: `order_input`/yard delivery accept a grade, `stampDieselLot`
  persists it, `get_inventory` projects `fuelGrade`, and `dieselQuoteCentsPerL` adds a winter blend
  premium.
- Restore a grade-switch path for a full tank (drain to yard/pump, or swap-in-place as HEAD did)
  and make `COLD_START_REFUSED` point at it when `fuelTankL >= fuelCapacityL`.
- Either read `daysUntilFreeze`/`fuelLitres` in `layUpToolEntry` or delete them from the schema and
  the fallback table.
- Expose the winterisation flag through run config/CLI or delete the opt-in branch; filter
  `machineWinterisationDue` to machines that can actually be winterised.
- Clear `winterDiesel` at spring thaw (or when the persisted blend share reaches zero).
