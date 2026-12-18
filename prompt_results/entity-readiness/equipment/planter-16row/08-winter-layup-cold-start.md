# Stage 8: Winter lay-up and cold start

**Stage verdict: Partially functional** — evidence class **source-verified**; no runtime probe. The previously open six-night cold-exposure cap is **resolved**; the open item is the leased-unit calibration stamp (stage 4).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `lay_up_machine` is provider-visible with explicit codes; `refuel` handles winter grade |
| Reachable | PASS | Night lay-up needs a covered, intact shed with free floor space; operator can request it |
| Executed | PASS | `applyMachineLayUp` posts one 8,500¢ line and persists off-season state across year rollover |
| Effective | PARTIAL | cold exposure capped at 6 nights/yr and 8%/night; cold-start refusal has `refuel` recovery; lease calibration still missing |
| Observable and recoverable | PASS | `NO_COVERED_STORAGE`, `SHED_FAILED`, `COLD_START_REFUSED`, `MACHINE_COLD_EXPOSURE` notices |
| Settled and durable | PASS | `withRecomputedResale` on exposure; lay-up persists `layUpThroughYearIndex = year + 1` |
| Repeatable and economical | NOT VERIFIED | no seed executed |

## Complete trace

- **Public tool/action.** `lay_up_machine` / `draw_machine_from_layup` (`machinery-logistics.ts`, around lines 1520–1871) with explicit `NO_COVERED_STORAGE`, `SHED_FAILED`, `INSUFFICIENT_FUNDS` codes and an 8,500¢ charge; `refuel` (`machinery-logistics.ts`, lines 955–1070) sets `winterDiesel` and clears `coldStartRiskPct`.
- **Registration / availability.** Lay-up is a public provider-visible tool (post-remediation); Night pass runs `applyMachineLayUp` in the freezing season (`machinery-system.ts`, lines 2442–2565; `automatic = true` so all eligible machines are laid up when a covered shed exists).
- **Handler / engine mutation.** `MACHINE_LAY_UP_COST_CENTS = 8,500` posts a balanced `repairs`/`cash` pair once per machine/year (lines 2495–2512); stamps `laidUp`, `layUpRequested: false`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex = clock.yearIndex + 1`, `layUpDay`, with shed cover revalidated by `layUpCoverActive` (lines 2388–2419) so a failed/sold shed resumes exposure.
- **Cold exposure.** `machineColdExposureLossPct` = `min(8, severity × (4 + risk × 16))`, severity = `(2 - tempC)/10` clamped 0..1 (`machinery.ts`, lines 1615–1632). `applyMachineColdExposure` skips laid-up/out-of-service machines, caps at `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` exposures per year (count resets when `lastColdExposureYearIndex !== yearIndex`), decays by `max(0.1, 1/(1 + n×0.25))`, and writes condition through `withRecomputedResale` (machinery-system.ts, lines 2572–2660). **The prior `PL16-COLD-CAP` is resolved.**
- **Cold start.** `COLD_START_UPSET_PCT = 0.25`; `coldStartFailureRisk(winterDiesel, freezing)` returns 0.25 only for summer diesel in a freeze (machinery.ts, lines 1585–1595). `machineCapabilityVerdict` refuses such a unit with `COLD_START_REFUSED` and `enablingTool: 'refuel'` (`scheduler/machine-capability.ts`, lines 270–289); winter-grade refuel clears the risk (`machinery-logistics.ts`, lines 955–958). Tractor-fed implements are exempt from fuel-start refusal but take the water-freeze risk (`sprayerWaterFreezeRisk`).
- **Calibration interaction.** `calibrate_equipment` refuses a laid-up machine (`MACHINE_LAID_UP`) or a freezing day (`FROZEN_GROUND`) with a `retry after thaw` hint (stage 4), so calibration is deferred, not silently skipped.
- **Persisted state / invariants / ledger / observation.** `laidUp` seam, `coldExposureCount`, `coldStartRiskPct`, `lastColdExposureYearIndex/Day`, notices `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE`; `assertStateInvariants` at tick; one 8,500¢ ledger posting.
- **Exact symbols / evidence.** `machinery-system.ts#applyMachineLayUp`, `#applyMachineColdExposure`, `#layUpCoverActive`, `#MACHINE_LAY_UP_COST_CENTS`; `machinery.ts#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`; `machinery-logistics.ts#lay_up_machine`. **Source-verified.**

## Entity-specific checks

- A laid-up 16-row planter takes zero cold-soak loss and persists across the year boundary; an unstored one loses at most 8% per night for at most 6 nights per year.
- Failed cold start is recoverable through `refuel` with winter diesel; an underpowered/frozen implement cannot be silently bound.
- Lease path still lacks the initial calibration stamp — carried as `PL16-LEASE-CAL-DEBT` (stage 4).

## Findings

- `PL16-LEASE-CAL-DEBT` **Medium** (cross-stage, see [findings-and-fixes.md](findings-and-fixes.md)). No cold-exposure finding remains open.

Back to the [pack index](README.md).
