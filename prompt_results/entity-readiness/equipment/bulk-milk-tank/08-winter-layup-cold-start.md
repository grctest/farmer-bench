# Stage 8 — Winter lay-up and cold start

**Stage verdict: Fully functional**

Seed/ruleset/opening/horizon: `audit-bulk-tank-2026` / `realism_v1` / `standard` / day 1–365. Runtime not re-probed.

## End-to-end trace

| Gate | Evidence class | Exact source / reality |
|---|---|---|
| Exposed — lay-up tool | source-verified | `tools/registry/machinery-logistics.ts#lay_up_machine` (1520) is provider-visible with explicit `NO_COVERED_STORAGE` (1571) and `SHED_FAILED` (1578) codes and posts one `MACHINE_LAY_UP_COST_CENTS = 8,500` balanced ledger line (1611–1655). A companion draw/return path is at 1789+. |
| Reachable — covered shed / cash | source-verified | `machinery-system.ts#coveredShedForNightLayUp` (2427) and `#layUpCoverActive` (2408) require a covered, intact shed with free floor; `lay_up_machine` checks cash before posting. |
| Executed — lay-up persists across year boundary | source-verified | `engine/machinery-system.ts#applyMachineLayUp` (2442) stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex = yearIndex + 1`, `layUpDay`; `engine/machinery.ts#machineLaidUpForYear` (733) reads `layUpYearIndex`/`layUpThroughYearIndex` so a prior-year lay-up never leaves a phantom work slot. Night pass calls it unconditionally in freezing season (machinery-system.ts:677). |
| Executed — cold-start risk | source-verified | `engine/machinery.ts#coldStartFailureRisk` (1589) = 0 when not freezing, 0 when winter diesel, `COLD_START_UPSET_PCT = 0.25` when summer diesel/coolant in a freeze (1585); `sprayerWaterFreezeRisk` shares the 0.25 band; `applyMachineColdExposure` stamps `coldStartRiskPct` on the machine and clears it when the freeze ends (2590–2610). |
| Executed — exposure loss is bounded | source-verified | `engine/machinery.ts#machineColdExposureLossPct` (1615) = `min(8, severity × (4 + risk × 16))`, severity from degrees below 2 °C; `machinery-system.ts#applyMachineColdExposure` (2572) decays by `max(0.1, 1/(1+exposureCount×0.25))` and stops at `exposureCount >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (2643) — 8%/night and 6 nights/year caps both live. Laid-up/covered machines take zero exposure (2622–2628). |
| Effective — recovery path | source-verified | `applyMachineColdExposure` emits `MACHINE_COLD_EXPOSURE` with `enablingTool: lay_up_machine` (2665–2674); the cold-start risk feeds `machineBreakdownProbability` (machinery.ts:317) and the breakdown/repair recovery (stage 7). A failed restart is therefore a repair/lay-up action, not a notice alone. |
| Effective — winter ambient does not freeze milk into a silent saleable asset | source-verified | The bulk-tank cooler uses weather `tMaxC` for passive conduction; a warm or failed cooler drives `dairyTankTick` toward 4/9 °C and the sale/collect gates (`milkAndBlock` TEMPERATURE, `milkOutletBlock` DUMPED) refuse a warm load regardless of season. There is no "frozen milk stays saleable" path. |
| Settled / durable | source-verified | Lay-up 8,500¢ posts once per machine-night with unique notice ids; cold exposure condition writes use `#withRecomputedResale`; invariants at tick.ts:117 and dispatcher.ts:1620. |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Lay-up charges 8,500¢ and persists across year boundary | source-verified | `machinery-logistics.ts#lay_up_machine`; `machinery-system.ts#applyMachineLayUp`; `machinery.ts#machineLaidUpForYear` |
| Cold start = 0.25 in a freeze with summer fuel | source-verified | `machinery.ts#coldStartFailureRisk`, `COLD_START_UPSET_PCT` |
| Exposure capped at 8%/night and 6 nights/year | source-verified | `machinery.ts#machineColdExposureLossPct`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`; `machinery-system.ts#applyMachineColdExposure` |
| Failed restart has actionable recovery | source-verified | `MACHINE_COLD_EXPOSURE` notice + breakdown/repair path |

## Findings and notes

No open finding in this stage. The prior **BT-COLD-CAP** ("no annual cap on cold-exposure condition loss") is **resolved** in current source by the 6-night cap at `machinery-system.ts:2643` and the 8%/night cap in `machinery.ts#machineColdExposureLossPct`; do not re-report as open. COMMON-08 (silent Night lay-up no-op) is likewise resolved by the provider-visible `lay_up_machine` with explicit codes and a single 8,500¢ posting.

Back to [pack index](README.md).
