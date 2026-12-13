# Stage 7 - Resistance across seasons

Question: is `resistanceFactorAfterSpray` live while `projectResistanceTrajectory` remains advisory?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | published constants | `src/farmbench/engine/application-constraints.ts:1794-1797,1835` | source-verified | pass |
| Executed | live in agronomy | `application-constraints.ts:1805-1826`; `src/farmbench/engine/agronomy.ts:620-730` | source-verified | pass |
| Executed | live in spatial spray health | `src/farmbench/engine/spatial-nutrients-spray-health.ts:861` | source-verified | pass |
| Executed | stamped on completed passes | `src/farmbench/engine/crop-operations.ts:209` | source-verified | pass |
| Effective | reduces spray reset, published | `agronomy.ts:1052,1685`; `src/farmbench/engine/observe-alerts.ts:3556` | source-verified | pass |
| Honest | projection advisory only | `src/farmbench/engine/pests.ts:1192-1248` | source-verified | pass |

## Trace

Same mode-of-action mechanism as the insect entities: repeated fungicide mode on corn accrues resistance, which lowers the spray-reset efficacy in the quality call and is reported to the agent; rotation and mechanical relief reset it; the streak resets at the year boundary. The multi-season projection helper has no caller. Repeated same-mode fungicide passes therefore persist a real penalty.

## Verdict

Resistance: **fully functional**.
