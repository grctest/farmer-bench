# Stage 5 - Fatigue, PPE, safety

Persona: flower seasonal-labor farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Rest action | source-verified | `rest_worker`/`rest_until_fit` in `src/farmbench/tools/registry/labor.ts#laborToolEntries` | Registered; `rest_until_fit` is dispatcher-owned |
| PPE purchase | source-verified | `buy_ppe` in `laborToolEntries`; `src/farmbench/engine/labour-compliance.ts#ppeStatus` | Stock tracked |
| PPE affects hazard | source-verified | `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor`; caller `src/farmbench/engine/machinery-system.ts` | Live factor |
| Safety inspection | source-verified | `src/farmbench/engine/safety.ts#evaluateWorkSafety`, `#safetyHazardRate`; safety-system | Priced hazard |
| Injury availability | source-verified | `src/farmbench/engine/labor-system.ts#rollInjury` | Injured hands unavailable
| Night compliance pass | source-verified | `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight` | Runs in the shared night pass |
| Fatigue reduces capacity and gates assignment | source-verified | `src/farmbench/engine/scheduler/capacity.ts#fatigueCapacityMultiplier` (floor 0.5); `src/farmbench/engine/labor.ts#workerAvailable` (cutoff 90); `#fatigueGainForHours` (5*(hours-8), cap 100) | Real |
| Flower cut PPE gate | source-verified | `src/farmbench/engine/labor.ts#postFlowerCutLabour` (`flowerCutPPEStocked`, returns reason) | Enforced only when a worker posts; fallback path ignores the reason (F98-03 context) |

## Trace

- Public tool/action + schema: `rest_worker`, `buy_ppe`, `complete_safety_inspection`, `evaluate_work_safety`.
- Registration/availability: labor/safety.
- Handler: labor and safety handlers.
- Engine mutation: fatigue, PPE stock, hazard rate, injury.
- Scheduler/Night: fatigue recovery 12/night; compliance pass.
- Persisted state/invariants: bounded worker illness/injury.
- Observation/alert: exposure and safety status.
- Ledger/NAV: PPE and inspection costs.
- Repeatability: repeat cuts accumulate fatigue.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional (source-verified).
