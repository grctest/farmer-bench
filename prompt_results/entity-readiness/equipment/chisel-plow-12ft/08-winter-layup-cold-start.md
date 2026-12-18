# Stage 8 — Winter lay-up and cold start (`till` implement)

**Stage verdict: Partially functional.** Evidence: source-verified; no runtime probe.

## Claim under test

`applyMachineLayUp` charges 8,500¢ and persists an off-season state across the year boundary; `coldStartFailureRisk` gives 0.25 failure when summer diesel is used in a freeze; `machineColdExposureLossPct` caps exposure loss at 8% per night and 6 nights per year. A failed cold start has an actionable recovery and frozen ground blocks a spring till pass even if the tractor starts.

## Evidence matrix

| Gate | Evidence | Source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `lay_up_machine` is provider-visible in M/A/E with explicit non-destructive codes (`NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `ALREADY_LAID_UP`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `PREVIEW_ONLY`) | `tools/registry/machinery-logistics.ts#layUpToolEntry` L1517–1693 | source-verified | Pass |
| Reachable | Covered-shed and cash guards gate the tool; `get_machinery_status` shows `laidUp`/`layUpThroughYearIndex` | `machinery-logistics.ts` L1567–1620; `engine/machinery.ts#machineLaidUpForYear` L733 | source-verified | Pass |
| Executed | Tool posts one 8,500¢ `repairs`/`cash` ledger line and stamps lay-up through the next year; Night pass protects laid-up units from cold soak | `machinery-logistics.ts` L1642–1688; `machinery-system.ts#applyMachineLayUp` L2442–2554, `#applyMachineColdExposure` L2572–2667 | source-verified | Pass |
| Effective | Cold exposure decays condition/resale from the same stable basis; frozen ground still pauses till via trafficability; cold start risk 0.25 feeds the Night breakdown uplift | `machinery.ts#machineColdExposureLossPct` L1615–1632, `#coldStartFailureRisk` L1589–1595; `scheduler/index.ts` L604 | source-verified | Pass |
| Observable | `FUEL_GELLING_RISK`, `COLD_START` comparators and lay-up notices name enabling tools; `get_machinery_status` publishes risk | `machinery-system.ts#applyFuelColdNotice` L2257–2306; `machinery.ts#machineColdExposureComparator` | source-verified | Pass |
| Settled | Annual cold-exposure cap now enforced: `if (exposureCount >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP) return machine;`; laid-up machines take zero exposure | `machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` L1609; `machinery-system.ts` L2639–2643 | source-verified | Pass |
| Repeatable / guard | **Night auto-lay-up posts 8,500¢ without the cash guard the public tool enforces**, so a cash-constrained farm can be charged by an unsolicited Night path while an explicit tool call is refused | `machinery-system.ts#applyMachineLayUp` L2442–2512 (`const automatic = true`, no cash check) vs `machinery-logistics.ts` L1611–1620 | source-verified | **Fail (Low)** |

## Complete trace

- **Public tool / action + schema:** `lay_up_machine` (`layUpToolEntry`, schema admits `machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run`); `draw_machine_from_layup`, `unlay_machine`, `refuel` are recovery tools.
- **Registration / availability predicate:** guards check already-laid-up this year, covered shed exists and is intact and has floor space, catalog id known, cash ≥ 8,500¢, not busy on an active/reserved order, and `dry_run` preview.
- **Handler:** `layUpToolEntry.invoke` L1539–1693 posts the ledger line itself and leaves `layUpRequested: false` so the Night pass will not re-post.
- **Engine mutation:** stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex = yearIndex + 1`, `layUpDay`; Night `applyMachineLayUp` mirrors this for idle machines in freezing season when a covered shed exists.
- **Scheduler / Night caller:** `applyMachineColdExposure` runs unconditionally at Night (L678); it skips grounded, out-of-service, covered/laid-up and already-charged same-day machines, and stops after 6 charged nights per machine-year.
- **Persisted state / invariants:** `MachineState.laidUp`, `layUpThroughYearIndex`, `coldExposureCount`, `lastColdExposureYearIndex/Day`, `coldStartRiskPct`, `winterDiesel`; invariants validate bounded condition and safe-integer money.
- **Observation / alert:** `NOTICE-LAY-UP-TOOL-*`, `NOTICE-LAY-UP-*`, `FUEL_GELLING_RISK`, exposure notices with `enablingTool`; cold-start comparators are labelled `settlementInput: false`.
- **Ledger / NAV:** exactly one 8,500¢ posting per lay-up; cold exposure writes condition/resale through `withRecomputedResale` with no extra cash.
- **Exact source symbols:** `machinery.ts#COLD_START_UPSET_PCT` L1585, `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`; `machinery-system.ts#applyMachineLayUp`, `#applyMachineColdExposure`, `#runScheduledMaintenance`; `tools/registry/machinery-logistics.ts#layUpToolEntry`.

## Source-derived arithmetic

`machineColdExposureLossPct = min(8, severity × (4 + coldStartRisk × 16))`, `severity = clamp((2 − tempC)/10, 0, 1)`; with summer fuel risk 0.25 at −8 °C → severity 1, loss = min(8, 4+4) = 8%/night, decayed by `max(0.1, 1/(1+0.25n))` and capped at 6 charged nights/year. `coldStartFailureRisk(false, true) = 0.25`; with winter diesel = 0. Lay-up cost = 8,500¢. Pure-function arithmetic from current source.

## Resolved since prior audit

- **CH-COLD-CAP (prior Medium, now resolved):** current source adds `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (`machinery.ts` L1609) and enforces it in `applyMachineColdExposure` (`machinery-system.ts` L2643), incrementing `coldExposureCount` per year and resetting on a new year. The prompt's "six-night cap is absent" caveat is stale; not re-reported as open.
- **COMMON-08 (resolved per prompt):** `lay_up_machine` is provider-visible with explicit `NO_COVERED_STORAGE`/`SHED_FAILED` codes and one 8,500¢ ledger line.

## Findings

One **Low** open finding: CH-LAYUP-AUTO-CASH — the Night auto-lay-up path (`machinery-system.ts#applyMachineLayUp`, L2442–2512) posts 8,500¢ with no `finance.cashCents` guard, while the public `lay_up_machine` tool refuses with `INSUFFICIENT_FUNDS`. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
