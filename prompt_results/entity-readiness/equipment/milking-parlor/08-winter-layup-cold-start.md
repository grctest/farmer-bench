# Stage 8 — Winter lay-up and cold start

**Stage verdict: Partially functional** (lay-up, cold exposure cap and recovery are live; no winter-approach refusal for milking).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `lay_up_machine` is provider-visible with non-destructive codes and one 8,500¢ ledger line | `tools/registry/machinery-logistics.ts#layUpToolEntry`; `machinery-system.ts#MACHINE_LAY_UP_COST_CENTS = 8,500` | source-verified | Pass (resolved) |
| Lay-up persists across the year boundary | `layUpThroughYearIndex = yearIndex + 1`, `layUpYearIndex` in `layUpToolEntry` and `applyMachineLayUp`; `machinery.ts#machineLaidUpForYear` | source-verified | Pass |
| `coldStartFailureRisk` = 0.25 for summer diesel in a freeze; `COLD_START_UPSET_PCT = 0.25` | `engine/machinery.ts#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`; `sprayerWaterFreezeRisk` for tankless kit | source-verified | Pass |
| Cold exposure loss capped at 8%/night and at 6 nights/year | `machinery.ts#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`; `machinery-system.ts#applyMachineColdExposure` line 2643 | source-verified | Pass (resolved) |
| Failed cold start has an actionable recovery | `refuel` stamps `winterDiesel`, status `coldStartRiskPct` → 0; `lay_up_machine` tool; `MACHINE_COLD_EXPOSURE` notice names lay-up | source-verified | Pass |
| Frozen water lines / icy approaches refuse a winter milking before it runs | No such gate in `collectLivestock`; a freezing collect only charges `COLD_WEAR_MULTIPLIER` wear and an optional ×1.5 force override | source-verified | **MP-WINTER-MILK (Medium)** |

## Complete trace

- **Tool/action/schema.** `lay_up_machine` (`machinery`, `lay_up_machine`, `M/A/E`) hand-written inputSchema: `machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run`. `unlay_machine`, `draw_machine_from_layup`, `refuel` (grade `winter`/`summer`), `schedule_maintenance` are the recovery tools.
- **Registration/availability.** `layUpToolEntry` is in `machineryToolEntries` (line 2039), admitted by `isAgentAdmitted`; checks `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `ALREADY_LAID_UP`, `PREVIEW_ONLY` before posting.
- **Handler/mutation.** `layUpToolEntry` posts one balanced `repairs`/`cash` 8,500¢ line and stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay` (plus sprayer drain seams). Night `applyMachineLayUp` can also lay up automatically when an intact shed has room, posting the same once; `layUpCoverActive` requires the referenced shed to still stand.
- **Engine mutation.** `applyMachineColdExposure` (Night, freezing season only) computes `machineColdExposureLossPct(temperature, risk)` with `risk = coldStartFailureRisk(winterDiesel, true)` for tanked kit or `sprayerWaterFreezeRisk(true)` for tankless exposed kit, decays it by `max(0.1, 1/(1+exposureCount×0.25))`, refuses after 6 charged nights/year, and applies condition via `withRecomputedResale`; one once-per-machine-per-day stamp.
- **Scheduler/Night.** `createMachinerySystem` calls `applyMachineLayUp` and `applyMachineColdExposure`; `rollBreakdown` in the night work pass layers `machineBreakdownProbability` cold risk capped at 0.6.
- **Persisted state/invariants.** `MachineState.laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `layUpDay`, `coldStartRiskPct`, `lastColdExposureYearIndex`, `lastColdExposureDay`, `coldExposureCount`, `condition`, `resaleValueCents`; invariants via dispatcher.
- **Observation/alert.** `MACHINE_COLD_EXPOSURE`, `MACHINE_LAID_UP`, `NO_COVERED_SHED` notices; `get_machinery_status` publishes `freezing`, `coldStartRiskPct`, `coldExposureApplicable`, `laidUp`, `layUpYearIndex`, `layUpDay`, `setupHint`, `daysUntilFreezingSeason` in `lay_up_machine` preview.
- **Ledger/NAV.** Lay-up 8,500¢ is one `repairs` debit / `cash` credit; cold exposure changes condition/resale only (NAV), no cash.
- **Repeat/economical.** Next year's lay-up charges again with a new `layUpYearIndex`; `unlay_machine` restores work eligibility; six-night cap bounds annual exposure. No runtime probe.

## Resolved since prior audit

- COMMON-08 (lay-up silent no-op) and MP-COLD-CAP (uncapped exposure) are both resolved in current source as shown above.

Back to [pack index](README.md).
