# Stage: guard precedence

Design intent: `lat.md/runner-internals.md#Guards, limits, and validation` publishes one ordered guard contract for both execution paths. The prompt asks that all four guards fire on one call rather than one short-circuiting silently.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | Rejections return a `ToolEnvelope` with a code. |
| Reachable | Yes | `invokeToolCore` runs on every tool call (`src/farmbench/runner/dispatcher.ts:1008`). |
| Executed | Yes | each guard branch returns before the next check (`:1017-1266`). |
| Effective | Yes | one code wins deterministically. |
| Observable/recoverable | Yes | envelopes carry context (`phase`, `roundsUsed`, `maxRounds`, `lockedUntilPhase`, `reason`). |
| Settled/durable | N/A | no state mutation on rejection. |
| Repeatable/economical | Yes | pure ordering. |

## Implemented order (source)

1. `ROUND_BUDGET_EXHAUSTED` (`:1017-1030`) - except `end_phase`/`end_day`.
2. `VALIDATION_ERROR` for non-JSON args (`:1032-1047`).
3. `PAYLOAD_TOO_LARGE` (`:1048-1061`).
4. `UNKNOWN_TOOL`, or `LIMIT_REACHED` on the third identical unknown call (`:1070-1098`).
5. `PHASE_NOT_ALLOWED` against the tool's declared phase (`:1100-1114`).
6. `EXTERNAL_LABOR_DISABLED` (`:1116-1129`).
7. `VALIDATION_ERROR` for unsupported `dry_run` / `undefined` args (`:1130-1162`).
8. `PHASE_NOT_ALLOWED` for non-interactive Night (`:1164-1184`).
9. `TOOL_NOT_AVAILABLE` for a missing prerequisite domain (`:1186-1205`).
10. `BANKRUPT` for non-`get_`/non-`reflect` calls (`:1207-1217`).
11. `PHASE_NOT_ALLOWED`/`NO_CREW` for session availability (`:1219-1248`).
12. `LIMIT_REACHED` failure lock (`:1250-1266`).

## Published contract

`src/farmbench/runner/invoke-guards.ts:3-9` says: `ROUND_BUDGET_EXHAUSTED → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE → BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED`.

## Notes

The code runs both phase checks before `TOOL_NOT_AVAILABLE` and `BANKRUPT`, so on a bankrupt farm at Night a known mutation tool returns `PHASE_NOT_ALLOWED`, never `BANKRUPT`. This is F47-1. The guards are also first-match returns by design, so "all four fire" is not the implemented model (F47-2).
