# Stage 2 — Discovery and interaction

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `get_community` / `get_reputation` discovery | `src/farmbench/tools/registry/community.ts:289-368` | source-verified |
| `get_drift_risk` observation | `src/farmbench/tools/registry/community.ts:1629-1665` | source-verified |
| Spray/manure work-order tools registered | `src/farmbench/tools/registry.ts:145-157,736-738` | source-verified |
| No id-resolved water setback tool | `work-order-planning.ts:453-458`; `CR-01` | source-verified |

## Complete trace

- Agent discovers water-body neighbour via `get_community`; spray/manure interactions go through work-order tools whose buffer uses `nearestSensitiveNeighbour`, not the creek id (CR-01).
- `trade_with_neighbour` can interact but has no kind gate (NB-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Discovery — yes. Documented interaction via public tool — generic; id-specific setback — CR-01.

## Findings raised here

- NB-01 (Medium), CR-01 (Medium).
