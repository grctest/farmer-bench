# Stage 8 — Winter lay-up and cold start

**Stage verdict:** Partially functional. `lay_up_machine` exists and `applyMachineLayUp` charges 8,500¢ once/year, persists `laidUp`/`layUpYearIndex`, and suppresses cold-soak loss; `coldStartFailureRisk` returns 0.25 for summer diesel in a freeze and `machineColdExposureLossPct` caps at 8% with a 6-night/year cap. But the sprayer has no `fuelTankL` (tractor-fed, null onboard fuel capacity), so both cold-start and cold-exposure branches skip it entirely; there is no winter boom drain/cleanout tied to lay-up.

**Evidence class:** source-verified; no runtime probe.

## Evidence matrix

| # | Material claim | Class | Source symbol (file:line) | Gate | Result |
|---|---|---|---|---|---|
| 8.1 | `lay_up_machine` exposed, sets `layUpRequested` | source-verified | `machinery-logistics.ts#lay_up_machine:708`; `lat.md/machinery-labor.md:41` | Exposed | Pass |
| 8.2 | Lay-up charges 8,500¢ once/year and persists `laidUp`, `layUpYearIndex`, `layUpDay` | source-verified | `machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:968`, `#applyMachineLayUp:990-1057` | Settled | Pass |
| 8.3 | Standard requires explicit opt-in; realism auto-lays up in freeze window | source-verified | `machinery-system.ts:991-1001` | Reachable | Pass |
| 8.4 | Cold-start risk 0.25 summer diesel in freeze, 0 with winter diesel / no freeze | source-verified | `machinery.ts#coldStartFailureRisk:998-1004` | Effective | Pass helper |
| 8.5 | Cold exposure loss capped 8%/night, 6 nights/year | source-verified | `machinery.ts#machineColdExposureLossPct:1011-1028` (min 8); `machinery-system.ts:1098-1103` (`exposureCount >= 6 ? 0 : ...`) | Effective | Pass |
| 8.6 | Cold exposure only applies to machines with `fuelTankL !== undefined` | source-verified | `machinery-system.ts:1087`; `scenario.ts:365-371`; `equipment.json:164` (sprayer `fuel_capacity_l: null`) | Effective | **Fail** — SPS-60-07 |
| 8.7 | Cold-start risk consulted only for machines with positive fuelTankL | source-verified | `machinery-system.ts:182-185` | Effective | **Fail** — SPS-60-07 |
| 8.8 | Failed cold start has actionable notice/hint | source-verified | `machinery.ts#coldStartFailureRisk`; `machinery-system.ts#applyFuelColdNotice:867-919` (FUEL_GELLING_RISK); lay-up enabling hint `observe-alerts.ts:937` | Observable | Partial — sprayer not covered |
| 8.9 | No winter drain/cleanout; residue persists across year boundary | source-verified | `sprayer-hygiene.ts#cleanSprayer:341-359`, residue seam `:48-52`; `applyMachineLayUp` has no residue handling | Effective | **Fail** — SPS-60-10 |

## Full end-to-end trace

**Public tool/action + exact schema.** `lay_up_machine` (domain `machinery`, action `lay_up`, phase `M/A/E`), `manage_sprayer action=clean|rinsate|status` (`sprayer-hygiene.ts`), `refuel` with winter-grade diesel via `registry/machinery-logistics.ts:217`.

**Registration / availability predicate.** Both registered once; `repair`/`lay_up` in `machineryToolEntries`; `manage_sprayer` in sprayer-hygiene registry. No phase lock beyond `M/A/E`.

**Handler.** `lay_up_machine.invoke` sets `layUpRequested: true` on the machine; `applyMachineLayUp` runs at Night and, for a serviceable, non-busy machine, posts the cost and stamps `laidUp: true`, `layUpYearIndex`, `layUpDay`, then emits `MACHINE_LAID_UP` (`machinery-system.ts:990-1057`).

**Engine mutation.** `applyMachineColdExposure` computes nightly mean temperature from `weatherForRunDay`, skips non-fuel machines and laid-up machines, computes `coldStartFailureRisk`, caps loss with `machineColdExposureLossPct`, decrements `condition`/`resaleValueCents`, stamps `coldStartRiskPct`, `lastColdExposureDay`, `coldExposureCount`, emits `MACHINE_COLD_EXPOSURE` (`machinery-system.ts:1064-1136`).

**Scheduler/Night caller.** Night branch of `createMachinerySystem.run` calls `applyMachineOdometer` (realism only), `applyMachineLayUp`, `applyMachineColdExposure`, `runScheduledMaintenance`, delivery notices (`machinery-system.ts:301-314`).

**Persisted state + invariants.** `layUpRequested`, `laidUp`, `layUpYearIndex`, `layUpDay`, `winterDiesel`, `fuelTankL`, `coldStartRiskPct`, `coldExposureCount`, `lastColdExposureYearIndex/Day` on `MachineState`; `sprayer-hygiene` residue seam validated by `assertSprayerHygieneState` (`invariants-extra.ts`).

**Observation/alert.** `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE`, `FUEL_GELLING_RISK` notices; `get_machinery_status` exposes condition/fuel grade; `manage_sprayer status` exposes `residueProductId` and alert message (`sprayer-hygiene.ts:601-605`).

**Ledger/NAV settlement.** Lay-up posts `repairs` debit / `cash` credit once (`machinery-system.ts:1012-1029`); cold-exposure condition loss lowers resale via the shared basis (`machinery-system.ts:1111-1113`); scoring reads resale (`scoring.ts:461`).

**Exact source symbols.** `tools/registry/machinery-logistics.ts#lay_up_machine:708`; `engine/machinery-system.ts#applyMachineLayUp:990`, `#applyMachineColdExposure:1064`, `#MACHINE_LAY_UP_COST_CENTS:968`, `#MACHINE_LAY_UP_NOTICE:971`; `engine/machinery.ts#coldStartFailureRisk:998`, `#machineColdExposureLossPct:1011`; `engine/sprayer-hygiene.ts#cleanSprayer:341`.

## Findings raised here
- **SPS-60-07 (Medium)**, **SPS-60-10 (Medium)**.
