# Stage 4 — Best and worst field conditions

**Question:** Do mud/frost/forced multipliers, persisted-condition grounding, trafficability and weed pressure reach the agent before a cultivation pass?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Mud ×2.5, frozen ×1.6, forced ×1.5 | `weatherWearMultiplier` `machinery.ts:193` | source-verified | Pass |
| Cold wear factor 4 / warm 0.5 | `machinery-system.ts:448`; `COLD_WEAR_MULTIPLIER` `machinery.ts:181` | source-verified | **Drift (prompt 2)** |
| Grounding/rate from persisted condition | `machineGrounded` `:705`; `machineWorkRateFactor` `:374` | source-verified | Pass |
| Trafficability gate | `scheduler/index.ts:613` | source-verified | Pass |
| Weed pressure gate at activation | `WEED_PRESSURE_BELOW_THRESHOLD` `registry-work-order-activation.ts:911` | source-verified | Pass |
| Weed pressure observable | `buildObservation` field views; `obs-info` weed pressure | source-verified | Pass |

## Trace

Order active → trafficability pause/override → weather wear/fuel uplift → activation weed-pressure and tool gates → progress → completion.

## Specifics and gaps

- Best ground (trafficable, emerged weeds, row crop) and worst (mud, frost, crusted, oversized weeds) are representable.
- Prompt drift: cold wear is 4.
