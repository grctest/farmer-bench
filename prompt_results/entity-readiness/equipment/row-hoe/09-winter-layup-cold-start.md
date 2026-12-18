# Stage 9 — Winter lay-up and cold start

**Stage verdict: Fully functional.** Evidence classes: `source-verified` (Night passes, cap enforcement, codes), `committed-artifact` (cost/constants). No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `lay_up_machine` / `unlay_machine` registered once, provider-visible, exact schema. |
| Reachable | PASS | Explicit non-destructive codes `NO_COVERED_STORAGE`, `SHED_FAILED`, `INSUFFICIENT_CASH`; Night automatic lay-up also runs. |
| Executed | PASS | `applyMachineLayUp` and `applyMachineColdExposure` called on Night in `createMachinerySystem.run`. |
| Effective | PASS | 8,500¢ posted once; `laidUp`/`layUpYearIndex` block hitch; condition/resale decay only for exposed machines. |
| Observable and recoverable | PASS | `MACHINE_COLD_EXPOSURE`, lay-up notices; `unlay_machine` and cold-start retry are real transitions. |
| Settled and durable | PASS | Balanced `repairs`/`cash` posting; post-call invariants. |
| Repeatable and economical | NOT RE-PROBED | Static only. |

## Complete trace

| Element | Value / source |
|---|---|
| Public tool / action | `lay_up_machine` / `unlay_machine` (`machinery-logistics.ts:1520/1789`). |
| Schema | `machineId`; `lay_up_machine` checks covered shed and cash before writing; `unlay_machine` charges the same 8,500¢ to return to service. |
| Registration / availability | Domain `machinery`, phase `M/A/E`, provider-visible; `NO_COVERED_STORAGE`/`SHED_FAILED` codes. |
| Handler / engine mutation | `lay_up_machine.invoke` posts one 8,500¢ `repairs`/`cash` entry and stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`. |
| Scheduler / Night caller | `applyMachineLayUp` (machinery-system.ts:2442) on Night; `applyMachineColdExposure` (2572) on Night; both inside `createMachinerySystem.run` (lines 677–678). |
| Persisted state / invariants | `laidUp`, `layUpYearIndex`, `coldExposureCount`, `coldStartRiskPct`, `lastColdExposureDay`, `condition`, `resaleValueCents`; post-call invariants. |
| Observation / alert | `MACHINE_LAY_UP_NOTICE`, `MACHINE_COLD_EXPOSURE`, `coldExposureApplicable`, `coldStartRiskPct`. |
| Ledger / NAV settlement | `MACHINE_LAY_UP_COST_CENTS = 8_500` posted once per lay-up; exposure writes condition/resale through `withRecomputedResale`. |

## Entity-specific checks (all source-verified)

- **8,500¢ lay-up and blocked hitch:** `MACHINE_LAY_UP_COST_CENTS = 8_500` (machinery-system.ts:2356); `machineLaidUpForYear(machine, yearIndex)` keeps a laid-up unit out of work capacity and binding (`resolveFleetBinding` refuses laid-up) until the stored year rolls over; `unlay_machine` is the non-destructive return path.
- **Cold-exposure cap 8%/night with decay:** `machineColdExposureLossPct` (machinery.ts:1615) = `min(8, severity × (4 + coldStartRisk × 16))`, severity from degrees below 2 °C; `applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount×0.25))` and **enforces `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`** at machinery-system.ts:2643 — one charge per machine per freezing night, per year.
- **0.25 summer-diesel-in-freeze penalty:** `COLD_START_UPSET_PCT = 0.25`; `coldStartFailureRisk(winterDiesel, freezing)` returns 0 for winter diesel, 0.25 for summer diesel in a freeze; `sprayerWaterFreezeRisk` shares the 0.25 band for tankless implements (row_hoe has `winterExposureEligible: true` at mint).
- **Non-destructive retry:** lay-up returns explicit codes and does not mutate on refusal; `unlay_machine` and post-winter reactivation are real transitions; a cold-start refusal leaves the machine/order state intact and the alert names the enabling tool.

## Resolved since prior audit

- **COMMON-08** (lay-up a silent Night no-op) is resolved: `lay_up_machine` returns explicit `NO_COVERED_STORAGE`/`SHED_FAILED` and posts one 8,500¢ ledger line; the prior pack's claim is historical.
- **RH-COLD-CAP** (prior row-hoe report: "no annual cap on cold-exposure condition loss") is **resolved in current source**: `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (machinery.ts:1609) is enforced in `applyMachineColdExposure` at machinery-system.ts:2643 with a per-year `coldExposureCount`. Do not re-report as open.

## Findings

None stage-specific.

Back to the [pack index](README.md).
