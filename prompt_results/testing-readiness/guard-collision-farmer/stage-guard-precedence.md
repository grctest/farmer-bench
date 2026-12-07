# Stage: guard precedence

Which guard wins when several conditions are true on one call.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Round budget | tool call | `maxRoundsForPhase` | `invokeToolCore` early return | none | Night phase rounds | none | `ROUND_BUDGET_EXHAUSTED` | none | `src/farmbench/runner/dispatcher.ts:1006-1019` | source-verified |
| Payload size | args JSON | `MAX_ARGS_BYTES`=64 KiB | early return | none | none | none | `PAYLOAD_TOO_LARGE` | none | `dispatcher.ts:1037-1050`; `runner/limits.ts:10` | source-verified |
| Unknown tool | tool name | `findTool` | 3-strike then `UNKNOWN_TOOL` | none | none | `failureCounts`, `lockedCalls` | `LIMIT_REACHED`/`UNKNOWN_TOOL` | none | `dispatcher.ts:1059-1087` | source-verified |
| Declared phase | tool def | `isToolAvailableInPhase` | early return | none | none | none | `PHASE_NOT_ALLOWED` | none | `dispatcher.ts:1089-1103` | source-verified |
| Night gate | clock phase | `isInteractivePhase` | early return | none | Night | none | `PHASE_NOT_ALLOWED` | none | `dispatcher.ts:1153-1173` | source-verified |
| Prerequisite | tool def | `hasDomain` | early return | none | none | none | `TOOL_NOT_AVAILABLE` | none | `dispatcher.ts:1175-1194` | source-verified |
| Bankruptcy | farm state | `bankruptcyReason` + `isTerminatedCallBlocked` | early return | none | none | none | `BANKRUPT` | none | `dispatcher.ts:1196-1206`; `invoke-guards.ts:18-20` | source-verified |
| Phase lock / limit | session | `lockedCalls` | early return | none | none | `lockedCalls` | `LIMIT_REACHED` | none | `dispatcher.ts:1244,1316,1366` | source-verified |

## Trace

The documented order (`lat.md/runner-internals.md:29`, mirrored in
`invoke-guards.ts:3-9`) is:

`ROUND_BUDGET → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE → BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED`

The order actually executed by `invokeToolCore` is:

1. `ROUND_BUDGET_EXHAUSTED` (1006)
2. JSON-not-serializable `VALIDATION_ERROR` (1021)
3. `PAYLOAD_TOO_LARGE` (1037)
4. `UNKNOWN_TOOL` / unknown-tool 3-strike `LIMIT_REACHED` (1059)
5. `PHASE_NOT_ALLOWED` for the tool's declared phase (1089)
6. `EXTERNAL_LABOR_DISABLED` (1106)
7. `dry_run` `VALIDATION_ERROR` (1119)
8. undefined-arg `VALIDATION_ERROR` (1137)
9. `PHASE_NOT_ALLOWED` for the non-interactive Night clock (1153)
10. `TOOL_NOT_AVAILABLE` prerequisite (1175)
11. `BANKRUPT` (1196)
12. `PHASE_NOT_ALLOWED`/`NO_CREW` when the tool is not in the available set (1208)
13. `LIMIT_REACHED` for locked/failed calls (1244+)

Consequences for the collision state described in the prompt (budget spent,
unknown tool, bankrupt, Night):

- If the round budget is already spent, the call returns
  `ROUND_BUDGET_EXHAUSTED` and no other guard is evaluated.
- If the name is unknown, `UNKNOWN_TOOL` (or `LIMIT_REACHED` on the third
  identical attempt) wins before any phase/bankrupt check.
- If the name is known, a mutation tool at Night returns `PHASE_NOT_ALLOWED`
  *before* the bankruptcy check, so `BANKRUPT` is unreachable for that call.
  This directly contradicts the documented `BANKRUPT → PHASE_NOT_ALLOWED`
  ordering.

## Conclusion

Partially functional. Exactly one guard wins by design; the winner is stable
and deterministic, but the documented precedence is wrong for
`PHASE_NOT_ALLOWED` versus `BANKRUPT` and `TOOL_NOT_AVAILABLE`.
