# Stage 8 — Winter lay-up and cold start

**Stage verdict: Partially functional.** Lay-up is a real, once-per-year 8,500¢ charge and the stored seam persists through the year boundary; `coldStartFailureRisk` returns 0.25 for summer diesel in a freeze and `machineColdExposureLossPct` caps at 8%/night with 6 nights/year. None of the cold chain reaches a parlor: no fuel tank means no cold-start roll, no exposure loss and no physical winter-milking gate.

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| 8,500¢ lay-up | `MACHINE_LAY_UP_COST_CENTS = 8_500` posted by tool and Night pass; once/year via `layUpYearIndex` | `src/farmbench/engine/machinery-system.ts:968-971,990-1057`; `src/farmbench/tools/registry/machinery-logistics.ts:704-808` | source-verified |
| Persist across year boundary | `laidUp`, `layUpYearIndex`, `layUpDay` are machine seams; exposure counters reset by year | `machinery-system.ts:1030-1041,1098-1117` | source-verified |
| Cold-start 0.25 | `coldStartFailureRisk(winterDiesel, freezing)` = 0 when winter diesel or no freeze, else 0.25 | `src/farmbench/engine/machinery.ts:997-1004` | source-verified |
| Exposure cap 8%/night | `min(8, severity × (4 + risk × 16))` | `machinery.ts:1011-1028` | source-verified |
| 6 nights/year | `exposureCount >= 6 ? 0 : ...` | `machinery-system.ts:1098-1103` | source-verified |
| Parlor enters cold regime? | `fuel_capacity_l: null`; exposure returns early when `fuelTankL === undefined`; cold-start roll requires `fuelTankL > 0` | `catalog/data/equipment.json:851`; `machinery-system.ts:182-185,1086-1088` | source-verified (defect MP-02) |
| Failed cold start recovery | Notice names `lay_up_machine`; no failure state on the machine or retry tool | `src/farmbench/engine/observe-alerts.ts:921-938` | source-verified |
| Frozen lines / icy approach gate | `isFreezingSeason` and `weatherWearMultiplier` are field-order based; collect has no freeze argument | `machinery.ts:939-950,95-118`; `registry-livestock.ts:723-743` | source-verified (defect MP-09) |

## Full trace

- **Public tool / action + exact schema.** `lay_up_machine` (`machinery`, `lay_up_machine`, `M/A/E`) has a hand-written closed schema with only `machineId` (`machinery-logistics.ts:714-720`). No tool sets `winterDiesel` on a parlor except `refuel`, which requires a tank.
- **Registration / availability predicate.** `layUpToolEntry` appended once (`src/farmbench/tools/registry/machinery.ts:841`); `calibrateToolEntry`, `refuelToolEntry` alongside it. `applyMachineLayUp` in `standard` requires explicit `layUpRequested` (`machinery-system.ts:990-998`).
- **Handler.** `lay_up_machine.invoke` checks cash, posts 8,500¢ to repairs/cash, and stamps `laidUp`, `layUpRequested`, `layUpYearIndex`, `layUpDay` with a notice (`machinery-logistics.ts:721-808`). The Night pass skips machines already laid up this year, preventing double charging (`machinery-system.ts:1002-1004`).
- **Engine mutation.** `applyMachineColdExposure` lowers condition/resale for unstored machines in the fuel regime, capped at 8%/night and 6 nights/year (`machinery-system.ts:1064-1136`). `coldStartFailureRisk`/`rollBreakdown` fold cold risk into breakdown probability only when `fuelTankL !== undefined` (`machinery-system.ts:182-217`).
- **Scheduler / Night caller.** Lay-up, odometer and cold exposure run in the machinery tick at Night (`machinery-system.ts:305-309`); `applyFuelColdNotice` emits cold notices (`299`).
- **Persisted state + invariants.** `layUpRequested`, `laidUp`, `layUpYearIndex`, `layUpDay`, `coldStartRiskPct`, `lastColdExposureYearIndex/Day`, `coldExposureCount` are declared seams (`machinery.ts:45-55`; `src/farmbench/engine/state/land-state.ts:40-60`); bounds/safe-integers checked by the invariant hub.
- **Observation / alert.** `observe-alerts.ts:921-946` publishes cold-start risk, laid-up status and cold-exposure notices with `lay_up_machine` as the enabling tool; `get_machinery_status` reports `coldStartRiskPct`, `laidUp`, `layUpDay`, `freezingBasis` (`registry/machinery.ts:276-285`).
- **Ledger / NAV settlement.** Lay-up posts 8,500¢ once (`machinery-logistics.ts:751-767`); exposure loss changes condition and resale, hence NAV (`machinery-system.ts:1107-1118`; `scoring.ts:461-462`) — but never for the parlor.
- **Exact symbols / evidence class.** All **source-verified**; no probe of a freeze-night tick.
