# Stage 7 — Frost, winterisation and burst pipe (frost chain)

Verdict: **Partially functional** [source-verified].

- Live: `WINTERISATION_DEADLINE_DAY = 280`, `winterisationStatus`, `applyWinteriseCompletion` (wired at completion), `frostPlantingGate` (live at `tools/registry-work-order-planting.ts:137`), `frostProtectionOutcome` (18,000¢, capped lift), `burstPipeOutcome`, `BURST_PIPE_REPAIR_COST_CENTS = 65,000`, `BURST_REPAIR_WINDOW_DAYS = 21`, `pipeBurstIrrigationGate`, `applyBurstToField`/`clearBurstFromField`, `repair_burst_pipe`, `frostGuardActiveOn` (canonical), `MAX_FROST_ARMS_PER_NIGHT = 4`.
- **FW-05 (Medium)**: `water-operations.ts#frostHarvestGateForField` (777) has no caller outside its definition (grep).
- Trace: `water-rights.ts:955-1135`, `water-operations.ts`.
