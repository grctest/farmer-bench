# Stage 1 — Orientation

Does `buildObservation` surface deadstock, disposal deadlines and live cull candidates distinctly?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Cull slice | `observe-views.ts` (1040-1072) | source-verified | Works (see 45 F45-2) |
| Disposal slice | `observe-views.ts` (1075-1106) | source-verified | Partial |
| Disposal deadline | 1087-1095 `deadStockConditionSeverity` + `deadStockDeadlineHours` | source-verified | Works |
| Disposed flag | 1080-1086 (any `dispose` task after the latest death) | source-verified | Partial - not paired per death (enhancement NEW-01) |
| Disposal enabling tool | 1101 `enablingTool: 'manage_livestock'` | source-verified | Wrong |

## Trace

The observation separates `culls` (live sale) from `disposal` (deadstock with `deathDay`, `deadlineHours`, `disposed`, `daysSinceDeath`). The disposal slice's `enablingTool` names `manage_livestock`, but the only registered disposal action is `manage_predation action=dispose` (predation.ts:98-121; overdue notice at predation.ts:817).

## Agent view

- **Works:** deadstock and culls are distinct slices with a real deadline.
- **Broken:** following the disclosed enabling tool leads to a tool that has no `dispose` action.
- **Fix:** set `enablingTool: 'manage_predation action:dispose'` (and include `herdId`/method guidance).
