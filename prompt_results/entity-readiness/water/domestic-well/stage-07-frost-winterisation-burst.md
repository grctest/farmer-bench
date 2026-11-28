# Stage 7 — Frost, winterisation and burst pipe

Verifies hazards are seeded, dated, gated and recoverable.

| Claim | Evidence | Class |
|---|---|---|
| Winterisation | `WINTERISATION_DEADLINE_DAY=280` (`water-rights.ts:645`), `#winterisationStatus:677`, `#applyWinteriseCompletion:841` with live callers | source-verified |
| Frost planting | `#frostPlantingGate:902` (severe ≤0°C → 0.65 stand-failure, else 0.3) | source-verified |
| Frost protection | `#frostProtectionOutcome:1007`, `FROST_PROTECTION_COST_CENTS=18_000` (`:962`), lift 0.35/0.2; live via `water-operations.ts:350` | source-verified |
| Burst | `#burstPipeOutcome:709`, `BURST_PIPE_REPAIR_COST_CENTS=65_000` (`:659`), `BURST_REPAIR_WINDOW_DAYS=21` (`:662`), `applyBurstToField`/`clearBurstFromField` | source-verified |
| Guard predicate | `#pipeBurstIrrigationGate:795-806` blocks irrigation with `PIPE_BURST_ACTIVE` + `repair_burst_pipe` | source-verified |
| Repair tool | `tools/registry/infrastructure.ts` exposes repair with `enablingTool: 'repair_burst_pipe'` (`:529`) | source-verified |

**Trace:** weather/events → frost/burst/winterisation state → Night `advanceWaterOpsNight` → notices/cash → repair clears stamp. Now-fixed: `applyWinteriseCompletion` is not integration-only.
**Verdict:** PASS.
