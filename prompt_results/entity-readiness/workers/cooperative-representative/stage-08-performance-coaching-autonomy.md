# Stage 8 — Performance, coaching and autonomy

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `get_community` standing/band/kind observations | `src/farmbench/engine/community.ts:382-458` | source-verified |
| Co-op observation block includes standing | `src/farmbench/engine/observe.ts:1836,2630-2636` | source-verified |
| Standing/patronage/delivery state persisted | `src/farmbench/tools/registry/community.ts:658-685` | source-verified |
| Autonomy: accept/reject/call/penalise | `src/farmbench/engine/buyer-standing.ts:129-136`; `coop-system.ts#applyCoopCallDefault` | source-verified |

## Complete trace

- Agent sees standing, equity, delivery and observation hints; next enabling tools `join_coop`, `schedule_delivery`, `deliver_to_coop`, `pay_coop_call` are discoverable through observations.
- Conforming delivery and paid calls raise standing; default lowers standing/equity; no silent recovery (bounded persisted state).
- Autonomy simulated via blacklist, capital-call default and delivery window penalties.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Standing/equity/calls visible — yes ( standing priced-vs-donated split not disclosed — NB-03).
- Coaching feedback partially misleading — CR-01.

## Findings raised here

- CR-01 (Medium), NB-03 (Low).
