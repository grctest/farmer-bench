# Stage 3 — Advisory separation — `weed-resistance`

`pests.ts#projectResistanceTrajectory` is the published multi-season projection. It reuses `resistanceFactorAfterSpray` per season but has zero production callers; no cross-season projection reaches settlement. The live resistance path is derived from completed work orders instead.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `projectResistanceTrajectory` defined as multi-season projection | source-verified | PASS | src/farmbench/engine/pests.ts#projectResistanceTrajectory:651-686 |
| Zero production callers (definition only in src) | source-verified | FINDING (High) | grep over src/farmbench/**/*.ts: only pests.ts:651 |
| Not re-exported in public barrels / no tool | source-verified | FINDING (High) | grep: no barrel or registry hit |
| No cross-season projection reaches settlement | source-verified | FINDING (High) | scoring.ts#scoreFarmRun:930 has no resistance bucket |
| Live work-order streak path is the actual trajectory | source-verified | PASS | src/farmbench/engine/agronomy.ts:287-335 |

## Full trace

- **Public tool/action + exact schema.** No tool exposes the projection; only `scout_field` exposes the current derived factor.
- **Registration and availability predicate.** Not applicable — no registry entry.
- **Handler.** None.
- **Engine mutation.** None; the helper returns `readonly number[]`.
- **Scheduler/Night caller.** None in production; `fieldMoaResistance` recomputes from work orders on demand.
- **Persisted state and invariants.** Projection never written to field or work-order state.
- **Observation/alert.** No observation surfaces the projection.
- **Ledger/NAV settlement.** No posting or NAV delta.
- **Exact source symbols.** pests.ts#projectResistanceTrajectory:651-686; application-constraints.ts#resistanceFactorAfterSpray:1432; agronomy.ts#fieldMoaResistance:287; scoring.ts#scoreFarmRun:930.
- **Evidence class.** source-verified; runtime not re-probed.

## Gate notes

Exposed FAIL. Reachable FAIL. Executed FAIL. Effective FAIL. Observable FAIL. Settled/durable FAIL. Repeatable n/a.

## Stage verdict

**Not functional as an agent-facing capability** — advisory-only with no production caller, reported as the documented gap.
