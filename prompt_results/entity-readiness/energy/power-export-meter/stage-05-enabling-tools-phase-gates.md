# Stage 05 — Enabling tools and phase gates — power export meter

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: availability predicate | `tools/registry.ts#availableToolsForState:714` |
| source-verified: enabling tool for no meter | `engine/power-system.ts#settlePowerExport:527` |
| source-verified: phase M/A/E | `tools/registry/diversification.ts:248, :312` |

## Full implementation trace

**Availability.** Export tools are markets/M/A/E; status tools are `*`. `availableToolsForState` applies domain and phase locks.

**Prerequisite.** With no metered kWh, `NO_POWER_EXPORT` names `settle_energy_contracts`; the tool-boundary alias maps it to `NOTHING_TO_SETTLE` with the same enabling tool.

**Hidden state.** No hidden prerequisite: the agent can read the meter in `get_power_status` and `get_observation`.

## Conclusion

Reachability and next-tool disclosure are live. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
