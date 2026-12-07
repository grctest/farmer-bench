# Stage 4 — Best and worst field conditions

**Question:** Do mud/frost/forced multipliers, persisted-condition grounding and trafficability/stone class reach the agent before committing a 3 ac/h pass?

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
| Stone ceiling read before the pass | `registry-work-orders.ts:518`; `stoneCeilingByCrop` `engine/soil-grading.ts:370` | source-verified | Pass |
| Stone load exposed in observation | field views `engine/observe.ts`; `stoneBruiseRiskPct` `soil-grading.ts:383` | source-verified | Pass |

## Trace

Order active → trafficability/pause → weather wear/fuel uplift → completion reads `field.stoneLoad` → one class removed → trample penalty if young stand.

## Specifics and gaps

- Best ground (trafficable, stone load above the crop ceiling) is representable; worst (mud, frost, very stony) is representable.
- Prompt drift: cold wear is 4.
