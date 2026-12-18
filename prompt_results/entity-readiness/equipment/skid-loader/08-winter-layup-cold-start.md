# Stage 8 — Winter lay-up and cold start

**Stage verdict: Partially functional** (one Low internal drift: Night `automatic = true` makes the explicit `layUpRequested` gate inert; tracked as SKL-LAYUP-AUTO).

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| `lay_up_machine` posts 8,500¢ and is provider-visible with explicit codes | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (order 72.8, phase `M/A/E`); `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS = 8500` (line 2356) | source-verified | Pass (COMMON-08 resolved) |
| `applyMachineLayUp` invoked at Night | `machinery-system.ts` line 677 inside the `clock.phase === 'night'` branch | source-verified | Pass |
| Cold start with summer diesel in a freeze carries `coldStartFailureRisk = 0.25` | `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT = 0.25`, `#coldStartFailureRisk` (lines 1585–1595) | source-verified | Pass |
| `machineColdExposureLossPct` up to 8%/night, at most 6 exposures/year | `machinery.ts#machineColdExposureLossPct` (lines 1615–1632), `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (line 1609); `machinery-system.ts#applyMachineColdExposure` line 2643 | source-verified | Pass (SKL-COLD-CAP resolved) |
| Lay-up / shed gates are real and non-destructive | `layUpToolEntry` codes `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `ALREADY_LAID_UP`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS`, `PREVIEW_ONLY` | source-verified | Pass |
| Cold exposure consumes persisted state, not only a notice | `applyMachineColdExposure` writes `withRecomputedResale(machine, condition)`, `coldExposureCount`, `lastColdExposureDay/YearIndex`, `coldStartRiskPct` (lines 2653–2659) | source-verified | Pass |
| Night auto-lay-up ignores `layUpRequested` | `applyMachineLayUp` line 2443 `const automatic = true;` and line 2463 `if (!automatic && machine.layUpRequested !== true) continue;` | source-verified | **Divergent (Low)** |

## Complete loop trace

- **Exposed.** `lay_up_machine` is a single provider-visible tool with a closed input schema (`machineId`, `structureId`, `daysUntilFreeze`, `fuelLitres`, `dry_run`) and explicit non-destructive codes. It is the only player-facing lay-up action; `unlay_machine` is the recovery hint for a laid-up machine.
- **Reachable.** The tool requires an owned machine, a covered, intact `machine_shed` with free floor space (`coveredShedForLayUp`), enough cash, and no active/reserved work order. A catalog machine id that is not in the catalog is refused (`UNKNOWN_IMPLEMENT`). Freeze timing is disclosed via `daysUntilFreezingSeason`. The loader has a fuel tank, so it is in the cold-exposure regime.
- **Executed.** On success the tool posts a balanced `repairs`/`cash` pair of 8,500¢ and stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, plus a notice. At Night `applyMachineLayUp` runs the same posting/stamping for machines in freeze season when a covered shed exists; `applyMachineColdExposure` then charges unstored, working, non-laid-up machines a condition loss derived from `coldStartFailureRisk` and temperature, capped at 6 nights/year and reset by year.
- **Effective.** A laid-up loader is excluded from work capacity and binding (`machineLaidUpForYear` in `machineCapabilityVerdict` and `resolveFleetBinding`); its condition is protected at Night. An unstored loader loses condition and resale through `withRecomputedResale`, and `coldStartRiskPct` is published; a summer-fuel freeze gives risk 0.25, winter diesel gives 0.
- **Observable and recoverable.** `get_machinery_status` publishes `laidUp`, `layUpStructureId`, `coldExposureApplicable`, `coldStartRiskPct`; observation publishes `infrastructure.machines[].coldStartRiskPct/laidUp/enablingTool`. Notices: `MACHINE_LAY_UP_NOTICE`, `MACHINE_COLD_EXPOSURE`, `NO_COVERED_SHED`, `NOT_REQUESTED`. The cold exposure notice says "lay up before the freeze to avoid this".
- **Settled and durable.** One 8,500¢ posting per machine per lay-up; the tool's stamp prevents the Night pass from posting again (`layUpProtectionActive`). `coldExposureCount` is year-scoped, and `lastColdExposureDay` dedupes per day. Values persist across ticks and years; post-invoke invariants validate lay-up structure references (invariants.ts lines 791–805).
- **Repeatable and economical.** A second `lay_up_machine` call in the same year returns `ALREADY_LAID_UP`; a new year allows a fresh lay-up. Cold-exposure loss is bounded (≤8%/night, ≤6 nights/year, with 1/(1+0.25n) decay and a 0.1 floor). No runtime probe was performed.

### Divergence detail (SKL-LAYUP-AUTO)

`applyMachineLayUp` declares `automatic = true` unconditionally (line 2443), so the Night branch `if (!automatic && machine.layUpRequested !== true) continue;` (line 2463) is dead. Every non-laid-up, non-out-of-service, non-busy machine is laid up automatically once a covered shed exists in freeze season, regardless of whether the agent requested it. The explicit tool's `layUpRequested` stamp is therefore inert for the Night path; the agent cannot choose to keep the loader out in winter even when that would be economically preferable. Fix and regressions are in findings-and-fixes.md.

**Bottom line:** Lay-up is a real, posted, one-shot, source-wired mechanic and cold-exposure loss is now capped; the remaining Low drift is that the Night pass auto-lays-up rather than honoring the explicit request gate.
