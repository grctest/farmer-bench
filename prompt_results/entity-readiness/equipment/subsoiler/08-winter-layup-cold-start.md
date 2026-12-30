# Stage 8 — Winter lay-up and cold start

**Stage verdict: Fully functional** — the explicit `lay_up_machine` tool posts
one 8,500¢ charge, the Night pass lays up idle machines, cold exposure decays
bounded per night with a six-night annual cap, and frozen ground or a cold
start blocks deep work until handled.

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Lay-up tool | `tools/registry/machinery-logistics.ts#lay_up_machine` | provider-visible (M/A/E); explicit codes `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS`; one 8,500¢ `repairs`/`cash` ledger line | source-verified |
| Lay-up persistence | handler + `engine/machinery-system.ts#applyMachineLayUp` | stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`; Night automatic lay-up uses a covered intact shed; `MACHINE_LAID_UP` notice | source-verified |
| Cold-start risk | `engine/machinery.ts#COLD_START_UPSET_PCT` (0.25) + `coldStartFailureRisk` | 0.25 when winter diesel is absent and freezing, 0 with winter diesel or non-freezing | source-verified |
| Cold exposure | `engine/machinery.ts#machineColdExposureLossPct` + `applyMachineColdExposure` | `min(8, severity × (4 + 16 × risk))` pct; severity = clamp((2 − T)/10); decay `max(0.1, 1/(1 + 0.25 × count))`; nightly notice `MACHINE_COLD_EXPOSURE` with `lay_up_machine` | source-verified |
| Annual cap | `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` + `coldExposureCount` | present and enforced (resolves the prompt caveat) | source-verified |
| Implement exposure | `MachineState.winterExposureEligible` | a bought/leased subsoiler is stamped eligible; a tankless implement takes water-freeze exposure when unstored | source-verified |
| Cold start refusal | `engine/scheduler/machine-capability.ts` in `machineCapabilityVerdict` | `COLD_START_REFUSED` with `enablingTool: refuel` when a tanked unit would not start; alert at ≥25 % names `refuel` | source-verified |
| Winter diesel | `tools/registry/machinery-logistics.ts` `refuel` (`winter` grade) | pumps `winterDiesel` and clears `coldStartRiskPct` | source-verified |
| Frozen ground in spring | `engine/scheduler/machine-capability.ts` + `workWindowGateForOrder` | a frozen field is `TRAFFICABILITY` in the scheduler and `frozenPaused` in the tick even when the tractor starts | source-verified |
| Recovery | `unlay_machine`, `refuel`, `manage_work_windows` | each blocker has a named enabling tool | source-verified |

## End-to-end trace

1. **Exposed** — `lay_up_machine` is a provider-visible tool with a closed
   schema; `get_machinery_status` publishes `laidUp`, cold regime and fuel.
2. **Reachable** — the agent buys the subsoiler, works it, then lays it up at a
   covered shed; a shed-less farm gets `NO_COVERED_STORAGE` (and the Night pass
   leaves the unit exposed).
3. **Executed** — the tool posts the ledger line and stamps the year; the Night
   pass runs `applyMachineLayUp` and `applyMachineColdExposure` (cap 6).
4. **Effective** — a laid-up subsoiler takes no cold-soak loss; an exposed one
   loses up to 8 % condition on a freezing night, decaying per extra night and
   stopping at 6 nights. A frozen spring field is refused even if the tractor
   starts.
5. **Observable** — the tool result, `MACHINE_LAY_UP_NOTICE`,
   `MACHINE_COLD_EXPOSURE`, `coldStartRiskPct` alert (enabling `refuel`), and
   the `TRAFFICABILITY` code.
6. **Settled** — 8,500¢ posts once per year (same-year repeat is
   `ALREADY_LAID_UP`); the lay-up year survives the year boundary
   (`layUpThroughYearIndex = year + 1`); cold exposure rewrites condition and
   resale through `withRecomputedResale`.
7. **Repeatable** — the next year's lay-up charges again; `unlay_machine`
   clears the protection at the same price.

## Notes

- The cold-exposure annual cap is present in the current tree; the prompt's
  "remaining caveat" is stale.
- The subsoiler has no onboard tank, so `COLD_START_REFUSED` is carried by the
  150 hp tractor; the subsoiler itself is exposed through
  `winterExposureEligible`.
