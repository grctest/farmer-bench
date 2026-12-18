# Stage 9 — Winter lay-up and cold start

**Stage verdict: Fully functional.** **Evidence class: source-verified.** No runtime probe was performed.

**Run frame:** seed `'MW-AUDIT-7'`, `standard`, default opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence (file / symbol / literal) | Class |
|---|---|---|---|
| `lay_up_machine` provider-visible, 8,500¢ once, explicit codes | Pass | `lay_up_machine` (`tools/registry/machinery-logistics.ts` line 1520, domain `machinery`, phase `M/A/E`, no placeholder) returns `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` / `ALREADY_LAID_UP` and posts one `MACHINE_LAY_UP_COST_CENTS = 8_500` line (lines 1571–1700) — COMMON-08 resolved | source-verified |
| Lay-up changes state and blocks hitching | Pass | Stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`; `machineLaidUpForYear` (`machinery.ts#machineLaidUpForYear` line 733) and `resolveFleetBinding` / `machineCapabilityVerdict` refuse laid-up units | source-verified |
| Cold exposure capped at 8%/night, decaying | Pass | `machineColdExposureLossPct = min(8, severity×(4+risk×16))` (`machinery.ts#machineColdExposureLossPct` line 1615); Night `applyMachineColdExposure` multiplies by `max(0.1, 1/(1+0.25n))` and enforces `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (`machinery-system.ts#applyMachineColdExposure` lines 2572–2677) — MW-COLD-CAP resolved | source-verified |
| Summer-diesel-in-freeze 0.25 penalty | Pass | `COLD_START_UPSET_PCT = 0.25` (`machinery.ts` line 1585); `coldStartFailureRisk(winterDiesel, freezing)` returns 0 if winterised, else 0.25 (line 1589) | source-verified |
| Un-lay-up / cold-start retry non-destructive | Pass | `un_lay_up_machine` / `draw_machine_from_layup` entries (`machineryToolEntries` lines 2039–2041) post one 8,500¢ return line and clear stamps; cold risk clears automatically when freeze ends (`machinery-system.ts` lines 2590–2610) | source-verified |
| Lay-up on a real shed | Pass | Opening scenario includes `machine_shed` 3,000 sq ft condition 70 (`engine/scenario.ts` lines 122–129); `coveredShedForNightLayUp` / `coveredShedForLayUp` require intact, non-full shed | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `lay_up_machine` hand-written closed schema: `machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run` (`machinery-logistics.ts` lines 1526–1538). `un_lay_up_machine` and `draw_machine_from_layup` are siblings.
- **Registration/availability predicate.** All three entries are in `machineryToolEntries` (lines 2039–2041); `availableToolsForState` phase `M/A/E`; no placeholder.
- **Handler.** `lay_up_machine.invoke`: machine lookup → shed resolution → cash check → `applyEffects` cash posting → stamps `laidUp` for the year → notice; no silent Night no-op.
- **Engine mutation.** Night `applyMachineLayUp` (line 2442, `automatic = true`) lays up serviceable, unbusy machines at the first freezing night with a covered shed, charging 8,500¢ once; `applyMachineColdExposure` (line 2572) decays condition/resale for unstored machines, capped at 6 nights/year and one charge per machine-day.
- **Scheduler/Night caller.** Both run in `createMachinerySystem`'s Night branch (`machinery-system.ts` lines 676–678), after calibration and before lease repossession.
- **Persisted state & invariants.** `machine.laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `sprayerLayUp`, `coldStartRiskPct`, `lastColdExposureYearIndex`, `coldExposureCount`; ledger cash = `finance.cashCents`. `assertStateInvariants` bounds condition and stamps.
- **Observation/alert.** `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE`, `NO_COVERED_SHED` notices; `machineColdExposureComparator` publishes exposed-vs-laid-up loss with `settlementInput: false` and `enablingTool: 'lay_up_machine'` (`machinery.ts#machineColdExposureComparator` line 1660).
- **Ledger/NAV settlement.** `repairs`/`cash` 8,500¢ once; condition loss recomputes resale via `withRecomputedResale`, so NAV reflects cold damage.
- **Exact source symbols.** `machinery.ts#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#machineLaidUpForYear`, `#machineColdExposureComparator`; `machinery-system.ts#applyMachineLayUp`, `#applyMachineColdExposure`, `#MACHINE_LAY_UP_COST_CENTS`, `#MACHINE_LAY_UP_NOTICE`, `#layUpProtectionActive`, `#layUpCoverActive`; `tools/registry/machinery-logistics.ts#lay_up_machine`.

## Findings for this stage

None. COMMON-06 and COMMON-08 are verified resolved; the cold-exposure annual cap is present and used.

Back to [index](README.md).
