# Stage 9: Winter lay-up and cold start

**Stage verdict: Fully functional.** Evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `lay_up_machine`, `unlay_machine`, `draw_machine_from_layup` provider-visible with closed schemas |
| Reachable | PASS | covered-shed/cash/busy/condition gates with explicit codes; cold-start gate lives on the fuelled power unit |
| Executed | PASS | Night pass charges lay-up, applies bounded cold exposure, repossesses leases; activation blocks laid-up machines |
| Effective | PASS | 8,500¢ posting, `laidUp` stamp, ≤8%/night loss capped at 6 nights/year, 0.25 cold-start upset |
| Observable and recoverable | PASS | `coldExposureApplicable`, `coldStartRiskPct`, `MACHINE_COLD_EXPOSURE`, `NO_COVERED_STORAGE`, `SHED_FAILED` |
| Settled and durable | PASS | one ledger line per lay-up; condition/resale recomputed; protection survives year rollover |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Public tools/schema:** `lay_up_machine` (`tools/registry/machinery-logistics.ts#layUpToolEntry`, line 1517) closed schema `machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run`; returns `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `PREVIEW_ONLY`, `OK` (lines 1545–1641). `unlay_machine` (line 1754) and `draw_machine_from_layup` (line 1887) are the priced reversals.
- **Registration/availability:** `TOOL_REGISTRY` / `providerVisibleTools` admit all three; `MACHINE_LAY_UP_COST_CENTS = 8,500` and `MACHINE_LAY_UP_NOTICE = 'MACHINE_LAID_UP'` (`machinery-system.ts` lines 2356–2359). The handler posts exactly one balanced repairs/cash ledger line (lines 1642–1658) and stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex = year+1`.
- **Night lay-up:** `applyMachineLayUp` (`machinery-system.ts` line 2442) runs on every freezing Night; requires an intact, non-full `machine_shed` (`coveredShedForNightLayUp` line 2427), skips out-of-service/busy units, charges 8,500¢ once and posts `MACHINE_LAID_UP`/`NO_COVERED_SHED` notices (lines 2460–2565). A laid-up picker cannot be hitched: `machineLaidUpForYear` (`machinery.ts` line 733) is checked by `resolveFleetBinding` (`machinery-configure.ts` lines 91–101), `machineCapabilityVerdict` and activation (`registry-work-order-activation.ts` lines 1331–1341), each returning `MACHINE_LAID_UP` with `enablingTool: 'unlay_machine'`.
- **Cold exposure:** `applyMachineColdExposure` (`machinery-system.ts` line 2572) runs only at Night, reads weather via `weatherForRunDay`, spares covered machines (`layUpCoverActive`, line 2408), skips already-charged nights, and enforces `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (`machinery.ts` line 1609) at line 2643. Loss = `machineColdExposureLossPct(temperature, risk) × max(0.1, 1/(1+0.25×exposureCount))` (lines 2644–2648), with `machineColdExposureLossPct` capped at 8% per night (`machinery.ts` lines 1615–1632). Each charge writes condition/resale via `withRecomputedResale` and posts `MACHINE_COLD_EXPOSURE` with `lay up` advice.
- **Cold start:** `COLD_START_UPSET_PCT = 0.25` (`machinery.ts` line 1585); `coldStartFailureRisk(winterDiesel, freezing)` returns 0.25 for summer diesel in freeze (line 1589); the fuelled tractor is refused at binding via `COLD_START_REFUSED` with `enablingTool: 'refuel'` (`machine-capability.ts` lines 270–288). The picker (no tank) takes `sprayerWaterFreezeRisk(freezing) = 0.25` (`machinery.ts` line 1604) through the exposure/hazard path, and `get_machinery_status` reports `coldExposureApplicable`, `coldStartRiskPct`, `setupHint` (registry/machinery.ts lines 733–759). Refuelling winter grade and `unlay_machine`/`draw_machine_from_layup` are non-destructive retries.
- **Scheduler/Night caller:** `createMachinerySystem` runs calibration, odometer, service, lay-up, cold exposure and lease repossession in canonical order (lines 665–683).
- **Persisted state/invariants:** `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `coldExposureCount`, `lastColdExposureYearIndex/Day`, `coldStartRiskPct`, `condition`, `resaleValueCents`, ledger; invariants after invoke/tick.
- **Observation/alert:** see above; `machineColdExposureComparator` (`machinery.ts` line 1660) publishes exposed-vs-laid-up loss as `settlementInput: false`, `enablingTool: 'lay_up_machine'`.
- **Ledger/NAV settlement:** lay-up posts one 8,500¢ line; exposure changes NAV through persisted condition only.

## Entity-specific checks

- `applyMachineLayUp` charges 8,500¢ and stamps state that blocks hitch until `unlay_machine` — **PASS** (handler + Night pass + all binding gates).
- `machineColdExposureLossPct` caps at 8% per night, decaying with each exposure — **PASS**; annual cap 6 nights — **PASS** (ST-COLD-CAP resolved).
- `coldStartFailureRisk` applies the 0.25 summer-diesel-in-freeze penalty — **PASS** on the power unit; the picker's no-tank path uses the shared 0.25 water-freeze risk.
- Un-lay-up and cold-start retry are real non-destructive transitions — **PASS** (`unlay_machine`, `draw_machine_from_layup`, refuel-grade stamping, gates re-evaluated on retry).

## Findings

None stage-specific.

## Resolved since prior audit

- **COMMON-08** (lay-up silent Night no-op) — resolved: explicit `lay_up_machine` tool with the code set above and one 8,500¢ ledger posting.
- **ST-COLD-CAP** (prior target-folder finding: "no annual cap") — resolved by `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` enforced at `machinery-system.ts` line 2643 with yearly `coldExposureCount` reset.

Back to the [pack index](README.md).
