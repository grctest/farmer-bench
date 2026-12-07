# Stage 6: Ruleset gating

Confirm zone/cell overloads are gated and that any limitation is stated in the standard-facing docs.

Verdict: **Partially functional (documentation defect).**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | n/a | Gating is internal. |
| Reachable | Yes | `gridTickEnabled` is consulted every tick (`grid-tick.ts:1067`). |
| Executed | Yes | Opening fields always carry `gridRef` and `zones` (`scenario.ts:724-745`). |
| Effective | Yes | Gate returns true for the opening farm. |
| Observable/recoverable | Partial | LOD downgrade notice exists; no gate notice. |
| Settled/durable | n/a | — |
| Repeatable/economical | Yes | Pure predicate. |

## Per-stage trace

- Tool/schema: none.
- Registration/availability: `gridTickEnabled` (`grid-tick.ts:328-332`).
- Handler: `applyGridTickToState` early-returns when disabled (`grid-tick.ts:1067`).
- Engine mutation: none when disabled.
- Scheduler/Night caller: `agronomy.ts:2208`.
- Persisted state/invariants: `field.gridRef`, `field.zones` (`state/field-state.ts:159-162`).
- Observation/alert: none for the gate itself.
- Ledger/NAV: `gridQuality` seam.
- Source symbol: `spatial/grid-tick.ts#gridTickEnabled`.
- Evidence class: source-verified.

## Documentation mismatch

`gridTickEnabled` only checks that a field has both `gridRef` and `zones`. It does **not** inspect the ruleset. `spatial-realism.md:5` says "There is no standard/realism toggle" in one sentence and "it returns false for `standard`" in the next. The module header (`grid-tick.ts:12-17`) and `agronomy.ts:2206` also describe a `standard` no-op path. The current `RulesetId` type is `'realism_v1'` only (`state/advanced-systems-state.ts:15`) and `resolveRunConfig` always stamps it (`run-config.ts:241`), so the `standard` branch is historical. The limitation an agent actually faces is not a ruleset gate but the fact that the zone/cell deposit path writes `zoneSoils` while the grid burn reads separate rasters.
