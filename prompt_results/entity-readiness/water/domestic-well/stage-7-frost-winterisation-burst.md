# Stage 7 — Frost, winterisation and burst pipe (domestic well)

Verdict: **Fully functional** [source-verified].

- `WINTERISATION_DEADLINE_DAY = 280`; `winterisationStatus`; `applyWinteriseCompletion` has live callers (doc drift corrected); `frostPlantingGate` (severe ≤0 °C → 0.65 risk, else 0.3); `frostProtectionOutcome` (18,000¢, lift 0.35/0.2, capped 0.85); `burstPipeOutcome`; `BURST_PIPE_REPAIR_COST_CENTS = 65,000`; `BURST_REPAIR_WINDOW_DAYS = 21`; `pipeBurstIrrigationGate`, `applyBurstToField`/`clearBurstFromField`, `repair_burst_pipe`; `frostGuardActiveOn` is the shared guard predicate.
- The priced winterisation (6,000¢) is cheaper than the avoided burst (65,000¢), and a second repair cannot double-charge.
- Trace: `water-rights.ts:955-1135`, `water-operations.ts#advanceWaterOpsNight`.
