# Guard order contract

## Documented contract

`src/farmbench/runner/invoke-guards.ts:4-6` and
`lat.md/runner-internals.md:29` both state one order shared by the direct and
dispatcher paths:

```
ROUND_BUDGET → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE
→ BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED
```

`lat.md/tools.md#Dispatcher sessions` adds the surrounding pre-handler checks:
call-id length, JSON serialisability, argument size, canonical-hash failure key
and three-strike lock, phase/interactive-clock gates, external-labor and
dry-run flags, undefined-value rejection, owner-injury capability, prerequisite
domains, bankruptcy, then the closed schema from `validateToolArgs`.

## Implemented order

`src/farmbench/runner/dispatcher.ts#invokeToolCore` (`dispatcher.ts:1084-1524`):

| # | Check | Line | Code |
| --- | --- | --- | --- |
| 1 | round budget (`maxRounds > 0`, except `end_phase`/`end_day`) | 1093-1106 | `ROUND_BUDGET_EXHAUSTED` |
| 2 | JSON-serialisable args | 1108-1123 | `VALIDATION_ERROR` |
| 3 | args bytes > 64 KiB | 1124-1137 | `PAYLOAD_TOO_LARGE` |
| 4 | unknown / non-admitted tool (3rd identical → lock) | 1146-1176 | `UNKNOWN_TOOL` (published `NOT_FOUND`) / `LIMIT_REACHED` |
| 5 | tool not declared for the session phase | 1178-1192 | `PHASE_NOT_ALLOWED` |
| 6 | external-labor gate | 1195-1207 | `EXTERNAL_LABOR_DISABLED` |
| 7 | `dry_run` unsupported | 1208-1225 | `VALIDATION_ERROR` |
| 8 | undefined argument value | 1226-1240 | `VALIDATION_ERROR` |
| 9 | Night non-interactive (non-read, not `end_phase`/`end_day`) | 1242-1262 | `PHASE_NOT_ALLOWED` |
| 10 | prerequisite domain missing | 1264-1283 | `TOOL_NOT_AVAILABLE` (published `PHASE_NOT_ALLOWED`) |
| 11 | bankruptcy + terminated-blocked tool | 1285-1295 | `BANKRUPT` |
| 12 | tool not in the session's available set (crew) | 1297-1326 | `PHASE_NOT_ALLOWED` / `NO_CREW` |
| 13 | three-strike lock | 1328-1344 | `LIMIT_REACHED` |
| 14 | shape + schema | 1346-1381 | `VALIDATION_ERROR` |

So `BANKRUPT` is reachable only after both phase gates and the prerequisite
gate; `PHASE_NOT_ALLOWED` can win over it, and `LIMIT_REACHED` sits last except
for the unknown-tool strike branch at #4. `end_phase`/`end_day` skip #1 but not
#11.

## Night has no round budget

`PHASE_WINDOWS.night.maxRounds` is `0` (`src/farmbench/engine/clock.ts:42-48`),
and the round-budget branch requires `maxRounds > 0`
(`dispatcher.ts:1093-1095`). A "budget spent" state at Night therefore cannot
produce `ROUND_BUDGET_EXHAUSTED`; the prompt's four-way collision at Night is
not constructible with the round-budget guard active. Morning/afternoon/evening
have 10 rounds each.

## Runtime matrix (seed 1)

| Setup | Winner (both paths) |
| --- | --- |
| morning, budget spent, unknown tool, bankrupt | `ROUND_BUDGET_EXHAUSTED` |
| morning, budget spent, bankrupt, known mutation | `ROUND_BUDGET_EXHAUSTED` |
| morning, bankrupt, known mutation, budget free | `BANKRUPT` |
| night, unknown tool, bankrupt (rounds "spent") | `NOT_FOUND` (raw `UNKNOWN_TOOL`) |
| night, bankrupt, known Night mutation | `PHASE_NOT_ALLOWED` |
| night, bankrupt, morning-only tool | `PHASE_NOT_ALLOWED` |
| night, bankrupt, read-only `get_observation` | `OK` |

All `runtime-probed`. The table is the concrete counterexample to the documented
order: at Night a known mutation reports `PHASE_NOT_ALLOWED`, never `BANKRUPT`.
