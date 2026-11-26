# Stage 8 — Winter lay-up and cold start

**Stage verdict: Partially functional.** Lay-up cost/state and cold-start risk math are live, but the wagon (no on-board tank) is outside the cold-exposure regime, and there is no gate stopping frozen feed components from being mixed (TM-05, TM-10).

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| Lay-up charges 8,500¢ | `MACHINE_LAY_UP_COST_CENTS = 8_500`; tool posts `repairs`/`cash` | `src/farmbench/engine/machinery-system.ts:968`, `src/farmbench/tools/registry/machinery-logistics.ts:751-767` | source-verified |
| Off-season state persists across year | `laidUp`, `layUpYearIndex`, `layUpDay`, `layUpRequested` stamped and keyed by year | `src/farmbench/tools/registry/machinery-logistics.ts:768-775`, `src/farmbench/engine/machinery-system.ts:1000-1054` | source-verified |
| No double charge | Night pass skips when `laidUp && layUpYearIndex === clock.yearIndex` | `src/farmbench/engine/machinery-system.ts:1002-1004` | source-verified |
| Cold-start risk 0.25 on summer diesel in freeze | `coldStartFailureRisk(winterDiesel, freezing)` returns 0 or 0.25; used in breakdown probability and status | `src/farmbench/engine/machinery.ts:997-1004`, `src/farmbench/engine/machinery-system.ts:182-185,1097` | source-verified |
| Exposure cap 8%/night, 6 nights/year | `machineColdExposureLossPct` caps at 8; `exposureCount >= 6 ? 0 : ...` | `src/farmbench/engine/machinery.ts:1011-1027`, `src/farmbench/engine/machinery-system.ts:1098-1104` | source-verified |
| Actionable recovery | `FUEL_GELLING_RISK` notice and `MACHINE_COLD_EXPOSURE` notice name winter grade / lay-up; `refuel` accepts `grade:'winter'` | `src/farmbench/engine/machinery-system.ts:864-955,1124-1134`, `src/farmbench/tools/registry/machinery-logistics.ts:206-213` | source-verified |
| Wagon actually exposed? | `applyMachineColdExposure` returns early when `machine.fuelTankL === undefined`; mixer capacity is null | `src/farmbench/engine/machinery-system.ts:1086-1088`, `src/farmbench/catalog/data/equipment.json:822` | source-verified (defect TM-05) |
| Frozen feed mixed? | `mix_tmr` has no feed-temperature or frozen-component gate | `src/farmbench/tools/registry/inputs.ts:486-614` | source-verified (defect TM-10) |

## Full trace

- **Public tool / action + exact schema.** `lay_up_machine` (`src/farmbench/tools/registry/machinery-logistics.ts:708-721`) has a hand-written closed schema `{ machineId: string }`, so the provider schema and dispatch validation agree. `refuel` accepts `grade: summer|winter`.
- **Registration / availability predicate.** `layUpToolEntry` and `refuelToolEntry` are appended once (`src/farmbench/tools/registry/machinery.ts:841`); `lay_up_machine` is `M/A/E`, machinery domain.
- **Handler.** `lay_up_machine` checks existence/already-laid/cash, posts 8,500¢, stamps `laidUp`, `layUpRequested`, `layUpYearIndex`, `layUpDay`, and emits `MACHINE_LAID_UP` (`machinery-logistics.ts:721-808`). In `standard` the night pass only lays up machines with `layUpRequested`; in `realism_v1` it auto-lays during freezing season (`machinery-system.ts:990-1001`).
- **Engine mutation.** Cold exposure reduces `condition` and recomputes resale, bounded to 8% per night and six nights/year (`machinery-system.ts:1086-1119`); laid-up machines are skipped. A cold-start roll raises breakdown probability (`machinery-system.ts:182-217`).
- **Scheduler / Night caller.** `createMachinerySystem` calls `applyMachineLayUp`, `applyMachineColdExposure`, `applyFuelColdNotice` on night ticks (`src/farmbench/engine/machinery-system.ts:304-314`), inside the canonical `runTick` order (`src/farmbench/engine/tick.ts:29-47,96-124`).
- **Persisted state + invariants.** Lay-up/cold seams are on MachineState (`src/farmbench/engine/state/land-state.ts:34-79`); each tick validates invariants (`tick.ts:119-122`).
- **Observation / alert.** `get_machinery_status` reports `laidUp`, `layUpDay`, `winterDiesel`, `coldStartRiskPct`, `inFuelRegime` (`src/farmbench/tools/registry/machinery.ts:260-286`); `observe-alerts.ts:921-937` emits cold-start and laid-up alerts.
- **Ledger / NAV settlement.** Lay-up posts `repairs` debit / `cash` credit (`machinery-logistics.ts:751-767`); exposure lowers `resaleValueCents` and therefore NAV (`src/farmbench/engine/scoring.ts:461-462`).
- **Exact symbols / evidence class.** All **source-verified**; no fixed-seed winter run was probed.
