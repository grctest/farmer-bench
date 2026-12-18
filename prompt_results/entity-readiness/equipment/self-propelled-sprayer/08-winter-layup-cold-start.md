# Stage 8 — Winter lay-up and cold start

**Stage verdict: Fully functional.** `lay_up_machine` is a provider-visible tool with explicit non-destructive codes and one 8,500¢ ledger line; the Night machinery pass lays machines up in a covered shed, drains/segregates the sprayer system, and cold-start/cold-exposure now consume persisted state with an enforced annual cap.

## Evidence matrix

| Check | Source symbol | Finding / evidence class |
|---|---|---|
| Lay-up cost + writer | `machinery-system.ts#MACHINE_LAY_UP_COST_CENTS=8500` (#2356), `#applyMachineLayUp` (#2442): one balanced `repairs`/`cash` posting (#2495-2511), stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `sprayerLayUp:{tankDrained,chemicalSegregated}` (#2525-2533); called at Night #677 | Confirmed — `source-verified` |
| Public tool + codes | `registry/machinery-logistics.ts#lay_up_machine` (#1520, order 73, phase M/A/E) returns `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`/`ALREADY_LAID_UP`/`INSUFFICIENT_FUNDS` with no state change on refusal | Confirmed — `source-verified` |
| Cold start risk | `machinery.ts#COLD_START_UPSET_PCT=0.25` (#1585), `#coldStartFailureRisk` (#1589): summer diesel in freeze → 0.25, winter diesel → 0; `machine-capability.ts:270-289` refuses binding with `COLD_START_REFUSED` + `refuel` | Confirmed — `source-verified` |
| Cold exposure loss | `machinery.ts#machineColdExposureLossPct` (#1615) = `min(8, severity×(4+risk×16))`, severity from `(2−temp)/10` clamped; `machinery-system.ts#applyMachineColdExposure` (#2572) applies decayed loss via `withRecomputedResale` and emits `MACHINE_COLD_EXPOSURE` notice | Confirmed — `source-verified` |
| **Annual cap** | `machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP=6` (#1609), enforced at `machinery-system.ts:2643` (`if (exposureCount >= CAP) return machine`) | **Resolved since prior audit** — `source-verified` |
| Lay-up suppresses exposure | `applyMachineColdExposure` skips `layUpCoverActive` machines (#2625); laid-up machines also barred from binding by `machine-capability.ts:173-184` | Confirmed — `source-verified` |

## Complete trace

- **Public tool / schema.** `lay_up_machine` hand-written schema (`machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run`) at order 73; `refuel grade=winter` is the cold-start mitigation.
- **Registration / availability.** Single registration, phase M/A/E, dry-run domain machinery; no `prerequisite`.
- **Handler → engine mutation.** `lay_up_machine` checks shed cover/failure/capacity/cash → stamps `layUpRequested`/laid-up seam and posts one 8,500¢ line; Night `applyMachineLayUp` performs the automatic lay-up, posts the same cost and drains the sprayer; `applyMachineColdExposure` applies loss to unstored machines only.
- **Scheduler / Night caller.** `createMachinerySystem.run` calls `applyMachineLayUp` then `applyMachineColdExposure` unconditionally at Night (#677–678); `machine-capability.ts` consumes the laid-up and cold-start stamps at binding.
- **Persisted state / invariants.** `machine.laidUp`, `layUpYearIndex`, `layUpStructureId`, `sprayerLayUp`, `winterDiesel`, `coldStartRiskPct`, `coldExposureCount`, `lastColdExposureYearIndex/Day`, `resaleValueCents`; `state/invariants.ts:791` rejects lay-up referencing a sold shed.
- **Observation / alert.** `get_machinery_status` publishes `winterDiesel`, `coldStartRiskPct`, `coldExposureApplicable`; notices `NO_COVERED_STORAGE`/`SHED_FAILED`, `MACHINE_LAY_UP_NOTICE`, `SPRAYER_BOOM_DRAINED`, `MACHINE_COLD_EXPOSURE`, with enabling tools (`observe-alerts.ts:4426`).
- **Ledger / NAV settlement.** One 8,500¢ `repairs`/`cash` posting per lay-up; condition writes route through `withRecomputedResale`; scoring NAV machinery bucket reads the recomputed resale.
- **Exact source symbols.** `machinery-system.ts#MACHINE_LAY_UP_COST_CENTS`, `#applyMachineLayUp`, `#applyMachineColdExposure`; `machinery.ts#COLD_START_UPSET_PCT`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#sprayerWaterFreezeRisk`.

## Findings and resolution notes

- **Resolved since prior audit:** `COMMON-08` (lay-up was a silent Night no-op) — resolved: public tool with explicit codes and one ledger line (`source-verified`). `SP-03` ("no annual cold-exposure cap", still listed as open in the prompt note) — resolved in current source: `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP=6` is enforced per machine-year (`source-verified`). The 8%/night decay remains, but a machine cannot be charged beyond six nights per year.
