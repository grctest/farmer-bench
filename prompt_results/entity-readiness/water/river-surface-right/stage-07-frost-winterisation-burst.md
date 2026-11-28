# Stage 7 — Frost, winterisation and burst pipe

Verifies hazards are dated, gated and recoverable on the surface supply.

| Claim | Evidence | Class |
|---|---|---|
| Winterisation | `WINTERISATION_DEADLINE_DAY=280` (`water-rights.ts:645`), `winterisationStatus:677`, `applyWinteriseCompletion:841` with live callers | source-verified |
| Frost planting | `frostPlantingGate:902` (severe ≤0°C → 0.65, else 0.3 stand-failure risk) | source-verified |
| Frost protection | `frostProtectionOutcome:1007`, 18,000¢ (`:962`), lift 0.35/0.2; live via `water-operations.ts:350` | source-verified |
| Burst | `burstPipeOutcome:709`, 65,000¢ (`:659`), 21-day window (`:662`), `applyBurstToField`/`clearBurstFromField` | source-verified |
| Guard | `pipeBurstIrrigationGate:795-806` → `PIPE_BURST_ACTIVE` + `repair_burst_pipe` | source-verified |
| Repair tool | `tools/registry/infrastructure.ts:529` exposes repair | source-verified |

**Trace:** weather → hazard state → Night `advanceWaterOpsNight` → notices/cash → repair clears stamp. Prompt's doc-drift note about `applyWinteriseCompletion` is resolved.
**Verdict:** PASS.
