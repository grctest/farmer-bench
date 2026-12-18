# Stage 8: Winter lay-up and cold start

**Stage verdict: Partially functional.** The lay-up, cold-start refusal, cold-soak loss and annual cap are real; the automatic unrequested lay-up, the free draw-out beside the paid unlay, and the mean-temperature severity are open frictions. The prior "no annual exposure cap" finding is **resolved in current source**. Evidence classes: **source-verified**; no **runtime-probed** claim.

## Fixed configuration reasoned about

Seed `ut75-audit-2026`; ruleset `realism_v1`; canonical opening (utility tractor has a 70 L tank and summer fuel, so it is cold-start-refused in a freeze until winter diesel is loaded); horizon 365 days / 1,460 ticks including the freeze window (days ≤45 and ≥330 by calendar). No runtime probe.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `lay_up_machine` (72.8), `unlay_machine` (72.85), `draw_machine_from_layup` (72.86) registered once. |
| Reachable | PASS | No availability predicate; requires a covered, intact, non-full `machine_shed`. |
| Executed | PASS | Tool posts 8,500c and stamps the seam; the Night pass also lays up automatically in the freeze season. |
| Effective | PASS | Lay-up suppresses cold-soak; cold start risk refuses binding with summer fuel; exposure writes condition/resale. |
| Observable and recoverable | PASS | `MACHINE_LAID_UP`, `NO_COVERED_SHED`, `SHED_FAILED`, `SHED_FULL`, `ALREADY_LAID_UP`, `MACHINE_COLD_EXPOSURE`, `FUEL_GELLING_RISK`, cold comparator; recovery via `unlay_machine`/`draw_machine_from_layup`/`refuel`. |
| Settled and durable | PASS | Laid-up year stamps persist; exposure count is year-stamped and capped; once-per-day exposure guard. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; the paid unlay is dominated by the free draw (UT-M5). |

## Complete trace

| Field | Detail |
|---|---|
| Tool/action and exact schema | `lay_up_machine` (`layUpToolEntry`, order 72.8; hand-written `inputSchema` with `machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run`); `unlay_machine` (72.85; `machineId`/`machine_id`, `dry_run`); `draw_machine_from_layup` (72.86; `machineId`/`machine_id`). All phase `M/A/E`. |
| Registration and availability predicate | Spread into `machineryToolEntries`; one registration each; no `available()` predicate. |
| Handler | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`, `#unLayUpToolEntry`, `#drawMachineFromLayupToolEntry`. |
| Engine mutation | `coveredShedForLayUp`; stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex = year + 1`, `layUpDay`, sprayer storage. Night: `applyMachineLayUp` and `applyMachineColdExposure`; `layUpProtectionActive`/`layUpCoverActive`; `machineColdExposureLossPct`, `coldStartFailureRisk`, `withRecomputedResale`. |
| Scheduler/Night caller | Machinery TickSystem Night branch: `applyMachineLayUp` then `applyMachineColdExposure` (and `applyFuelColdNotice` earlier in the pass). Cold-start binding refusal lives in `machineCapabilityVerdict`. |
| Persisted state and invariants | `laidUp`, `layUpRequested`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`, `sprayerLayUp`; `coldStartRiskPct`, `lastColdExposureYearIndex`, `lastColdExposureDay`, `coldExposureCount`, `winterDiesel`; `assertStateInvariants` rejects a lay-up reference to a missing structure. |
| Observation | Notices above; `get_machinery_status` `laidUp`, `layUpYearIndex`, `layUpDay`, `coldStartRiskPct`, `freezing`/`freezingBasis`, `sprayerLayUp`; `machineColdExposureComparator` is observation-only (`settlementInput: false`). |
| Ledger/NAV settlement | Lay-up tool and Night pass post `repairs` 8,500c / `cash`; unlay posts the same 8,500c; draw posts nothing. Cold exposure writes condition/resale (NAV) with no cash. |
| Exact source symbols | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (8,500), `#MACHINE_LAY_UP_NOTICE`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#layUpProtectionActive`, `#layUpCoverActive`, `#coveredShedForNightLayUp`; `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` (0.25), `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` (6), `#machineColdExposureComparator`, `#isFreezingSeason`; `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`, `#unLayUpToolEntry`, `#drawMachineFromLayupToolEntry`. |
| Evidence class | Source-verified. |

## Entity-specific checks

- **Lay-up posts once.** The tool posts one 8,500c entry and stamps `layUpYearIndex`, so the Night pass skips it through `layUpProtectionActive`; a subsequent Night cannot double charge. `layUpThroughYearIndex = year + 1` keeps cover through the following spring.
- **Night lay-up is automatic.** `applyMachineLayUp` hard-codes `automatic = true`, so the `layUpRequested` branch (including the `NOT_REQUESTED` notice) is unreachable and every idle serviceable machine is laid up and charged 8,500c in the freeze season without an agent request (UT-M6).
- **Cold start.** `coldStartFailureRisk(winterDiesel, freezing)` returns 0.25 when freezing and the tank holds summer diesel, else 0. `machineCapabilityVerdict` refuses binding with `COLD_START_REFUSED` (enabling tool `refuel`) for a fuelled machine in a freeze without winter diesel. Winter grade comes only from the pump path or a winter yard lot.
- **Cold-soak loss.** `machineColdExposureLossPct` = `min(8, severity × (4 + risk × 16))`, severity `clamp((2 − temperatureC)/10, 0, 1)`. Each charged night is decayed by `max(0.1, 1/(1 + n×0.25))`. Severity uses the **daily mean** `(tMin + tMax)/2`, not the night minimum (UT-L3), so a sharp frost with a mild afternoon undercharges.
- **Annual cap (prior finding resolved).** `applyMachineColdExposure` returns the machine unchanged once `coldExposureCount >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` (6), and the count resets on a new year. Historical prior finding "UT-COLD-CAP: no annual cap" is therefore **historical**, not current.
- **Other guards.** One charge per machine per day; laid-up/covered machines and out-of-service or zero-condition machines are skipped; stale `coldStartRiskPct` is cleared when the freeze ends.
- **Two recovery prices.** `unlay_machine` charges 8,500c while `draw_machine_from_layup` clears the same stamps for free (UT-M5).
- **Lease-return duplication.** `repossessExpiredLeases` (machinery) and `machineryLeaseNight` (finance) both remove expired leased machines and emit different notices; machinery runs first, so the finance `LEASE_RETURN` notice never fires on the expiry day, while finance still settles the final scheduled payment.

## Findings

- UT-M5 (free draw-out dominates paid unlay), UT-M6 (unrequested automatic lay-up), UT-L3 (mean-temperature cold severity) - see [findings-and-fixes.md](findings-and-fixes.md).
- Resolved historical claim: UT-COLD-CAP.
