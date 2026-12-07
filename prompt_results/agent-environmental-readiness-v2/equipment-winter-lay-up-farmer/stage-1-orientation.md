# Stage 1 — Orientation (`get_machinery_status`)

The agent must see which machines are idle and their lay-up state.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Tool registered | Yes | `src/farmbench/tools/registry/machinery.ts:628` |
| Lay-up fields | `laidUp`, `layUpYearIndex`, `layUpDay`, `sprayerLayUp` | `src/farmbench/tools/registry/machinery.ts:763-766` |
| Cold fields | `freezing`, `winterDiesel`, `coldStartRiskPct`, `coldExposureApplicable` | `:719-748` |
| Machine busy/idle | Inferred from `outOfService`, `readyTick`; no direct idle flag | `:688-716` |
| Missing fields | `layUpThroughYearIndex`, `layUpStructureId`, cover-active | not projected |
| Observation alert | Laid-up alert names `unlay_machine` | `src/farmbench/engine/observe-alerts.ts:1528-1535` |
| Ledger/NAV | None (read-only) | |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** `get_machinery_status`, read-only, `phase: '*'`.
- **Registration/availability:** standard registry.
- **Handler:** projects machine state (`registry/machinery.ts:685-768`).
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** reads the lay-up stamps on `MachineState`.
- **Observation/alert:** laid-up machines raise an informative alert pointing at `unlay_machine`.
- **Ledger/NAV:** none.
- **Source symbol file:line:** `src/farmbench/tools/registry/machinery.ts:685-768`.
- **Evidence class:** source-verified.

## Verdict

**Functional, with partial fields.** The agent sees lay-up state and the current year, but not whether the
referenced shed still provides cover or how long protection lasts. Finding F6.
