# Stage 13 — Event-driven equity and patronage durability

**Verdict: Mostly functional (source-only).** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Night call settlement/default | `src/farmbench/engine/coop-system.ts:277-380` | source-verified |
| `get_community` co-op standing | `src/farmbench/tools/registry/community.ts:357-367` | source-verified |
| 4.2 km north in catalog | `src/farmbench/catalog/data/community/neighbours.json` | source-verified |

## Complete trace

- Co-op call settlement is a finance Night step inside `runTick` canonical order (`engine/tick.ts:26-43,80-105`).
- `get_community` maps every neighbour with standing/band/distance/bearing.
- Equity/call history live in `state.extendedSystems.coop` and `programsState.applications`.

## §3 specific checks

- Calls and patronage mutate persisted equity/cash on Night passes.
- Distance 4.2 km north makes the co-op a real nearby neighbour distinct from `npc-prairie`.
- No duplication/reset path found; runtime durability not probed.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
