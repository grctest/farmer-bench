# 09 — Winter lay-up and cold start

## Scope

Verify lay-up charges 8,500 c and stores state so the mulcher cannot be hitched without an
activation path; that cold exposure is capped at 8%/night and decays per exposure night;
that cold-start risk applies the 0.25 summer-diesel penalty in freeze; and that un-lay-up
and a cold-start retry are real transitions.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| `lay_up_machine` is provider-visible with an explicit schema | Pass | source-verified | `tools/registry/machinery-logistics.ts#layUpToolEntry` at 1526 (schema with `machineId`, `structureId`, `daysUntilFreeze`, `fuelLitres`, `dry_run`); included in `machineryToolEntries` (`machinery.ts:2161`) |
| Lay-up posts 8,500 c once | Pass | source-verified | `MACHINE_LAY_UP_COST_CENTS = 8_500` (`machinery-system.ts:2513`); tool posts `repairs`/`cash` (`machinery-logistics.ts:1655–1667`); automatic Night lay-up posts the same (`machinery-system.ts:2649–2660`) |
| Lay-up refuses without an intact covered shed | Pass | source-verified | `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` codes (`machinery-logistics.ts:1580–1612`) |
| Laid-up machine cannot bind without activation | Pass | source-verified | `machineLaidUpForYear` checked in `machineCapabilityVerdict` (`machine-capability.ts:199–208` → `MACHINE_LAID_UP`, `enablingTool: 'unlay_machine'`) and in `resolveFleetBinding` |
| Un-lay-up is a real non-destructive transition | Pass | source-verified | `unlay_machine` (`machinery-logistics.ts:1763–1850`) clears all lay-up stamps, charges 8,500 c, names no-op refusal when not laid up |
| Cold exposure cap 8% / night and decay per exposure night | Pass | source-verified | `machineColdExposureLossPct` (`machinery.ts:1690–1710`); `applyMachineColdExposure` multiplies by `max(0.1, 1/(1 + count×0.25))` (`machinery-system.ts:2785–2812`); `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (`machinery.ts:1684`) |
| Cold start 0.25 summer diesel penalty | Pass | source-verified | `COLD_START_UPSET_PCT = 0.25`; `coldStartFailureRisk` (`machinery.ts:1664–1671`); `COLD_START_REFUSED` gate in `machineCapabilityVerdict:292–320`; `coldStartRiskPct` stamped per cold night and cleared when freeze ends (`machinery-system.ts:2735–2750`) |
| Cold start retry is a real transition | Pass | source-verified | `refuel` handler records `winterDiesel: pumpGrade === 'winter'` (`machinery-logistics.ts:930, 962, 1077`); the gate then admits the machine; `coldStartRiskPct` is published in `get_machinery_status` and the comparator notice |
| Cold exposure skips laid-up/stored machines | Pass | source-verified | `layUpCoverActive` / `applyMachineColdExposure` (`machinery-system.ts:2748–2756`) |
| Lay-up notice and comparator disclose state | Pass | source-verified | `MACHINE_LAY_UP_NOTICE`, `MACHINE_COLD_EXPOSURE`, `machineColdExposureComparator` (`machinery.ts:1735–1776`) |

## End-to-end trace

- **Exposed:** `lay_up_machine`, `unlay_machine`, `draw_machine_from_layup` (all
  `M/A/E`); `get_machinery_status` publishes `laidUp`, `layUpYearIndex`,
  `winterDiesel` and `coldStartRiskPct`.
- **Reachable:** the agent buys a machine shed / covered storage, calls `lay_up_machine`
  with the mulcher id; the handler checks shed state, busy state and cash.
- **Executed:** the tool (and the Night pass in freeze) stamps `laidUp`, `layUpYearIndex`,
  `layUpThroughYearIndex`, `layUpStructureId` and posts 8,500 c.
- **Effective:** binding/activation refuses with `MACHINE_LAID_UP`; the cold-soak Night
  pass skips the machine; un-lay-up clears the stamps and returns it to service.
- **Observable:** explicit `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` codes;
  `MACHINE_LAID_UP`; cold exposure notices.
- **Settled / durable:** one ledger post per lay-up; state persists across years; the
  year-scoped comparison (`layUpYearIndex === clock.yearIndex`) prevents an old lay-up from
  leaking into the next season.

## Findings

None for lay-up/cold start.

## Outcome

Lay-up (cost, storage state, refusal codes), cold exposure and cold-start are wired.
**Functional.**
