# Gate 1 — Triggerable and reachable (sorghum)

Verdict: **Partial (source-verified core, not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action & schema | Planting/harvest work-order tools under `src/farmbench/tools/registry-work-order-planting.ts` and `registry-work-order-harvest.ts`; exact schemas not enumerated in this pass. |
| Registration / availability | `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`); availability predicate `availableToolsForState` not traced. |
| Handler | `plantingFrostStandFails` (`src/farmbench/tools/work-order-planning.ts:354`) is called at `registry-work-order-planting.ts:1481` and `:2053`. |
| Engine mutation | Frost/late-window stand failure writes a failed stand via the planting path; heat-dome kill at `src/farmbench/engine/agronomy.ts:1903`. |
| Scheduler/Night caller | Night agronomy pass `agronomy.ts:1939`. |
| Persisted state | `cropStand.stage = 'failed'`, `deathCause`, `dailyQuality` (`agronomy.ts:1915`). |
| Observation/alert | Not traced in this pass. |
| Recovery | Replant path via `replantTriggered`/`replantEconomics` (not traced). |
| Buyer/disposal gate | n/a for this gate. |
| Ledger/NAV | n/a until harvest. |
| Source symbol | `plantingFrostStandFails`, `frostKillFactor`, `stageForStandGdd`. |
| Evidence class | source-verified (call sites); runtime not re-probed. |

Notes: a Jul 5 planting with a 1300 °C-day requirement is source-arithmetically unlikely to mature
before the late-October frost tail, but the dispatcher path is not re-probed.
