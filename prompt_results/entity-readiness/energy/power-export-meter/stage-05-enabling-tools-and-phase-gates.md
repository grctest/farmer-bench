# Stage 5 — Enabling tools and phase gates

## Stage question

Can the agent reach `sell_power_export`/`settle_power_export` only when a metered balance exists and the phase is open, with `availableToolsForState` exposing the next enabling tool and a specific non-destructive code otherwise?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Both names registered in phase `M/A/E`. |
| Reachable | Partial | source-verified | The tools are always listed in an interactive phase; there is no balance-based availability predicate. |
| Executed | Pass | source-verified | Empty balance returns a specific code. |
| Effective | Pass | source-verified | A real balance settles. |
| Observable | Pass | source-verified | `NO_POWER_EXPORT` names `settle_energy_contracts`; `GRID_DOWN` names `get_power_status`. |
| Settled & durable | Pass | source-verified | Unchanged on rejection. |
| Repeatable | Pass | source-verified | Same code on retry. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Phase declaration | `diversification.ts` lines 305, 317 (`phase: 'M/A/E'`) | source-verified | Confirmed. |
| `available` predicate | tool entries have none; `availableToolsForState` filters only declared predicates/prerequisites (`registry.ts` 747-771) | source-verified | **Gap:** no balance-based gating; discovery relies on data hints. |
| Phase gate in dispatcher | `dispatcher.ts` 1089-1103, 1153-1173 | source-verified | Night is non-interactive; a `M/A/E` tool is refused there. |
| Empty-balance code | `power-system.ts` 656-665 | source-verified | `NO_POWER_EXPORT` + `settle_energy_contracts`. |
| Grid-down code | 624-634 | source-verified | `GRID_DOWN` → `PRECONDITION_FAILED` at tool, `get_power_status`. |

## Trace

`availableToolsForState(state, phase)` → `toolsForPhase` → filter (no predicate for export tools) → dispatcher phase check → handler → engine guard → code and enabling tool in data.

## Source-verified specifics and gaps

- Phase gating is correct (source-verified).
- There is no state-based availability predicate, so the "expose the next enabling tool" requirement is met only through rejection data, not through the available-tools list (Low, PE-05-adjacent).
- `get_power_status` always advertises `settle_power_export` even with an empty meter (PE-05).
