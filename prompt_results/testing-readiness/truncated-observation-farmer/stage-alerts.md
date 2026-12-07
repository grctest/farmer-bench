# Stage: alert ordering and ceiling

How alerts are ranked before any cap is applied, and whether a critical alert
can be silently dropped.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Alert collection | none (internal) | n/a | `buildObservation` assembles alerts | read-only projection | none | none | alerts array | none | `src/farmbench/engine/observe.ts:3511-3519` | source-verified |
| Severity priority | none | n/a | `alertPriority` | none | none | none | ranking key | none | `src/farmbench/engine/observe-alerts.ts:3518-3523` | source-verified |
| Prompt selection | none | n/a | `selectPromptAlerts` | none | none | none | dedupe + rank | none | `src/farmbench/providers/prompt.ts:275-291` | source-verified |
| Tool slice order | tool names | `availableTools(session)` | `visibleToolNames` | none | none | none | enabling-tool order | none | `src/farmbench/providers/prompt.ts:322-366` | source-verified |
| 25-alert trim | none | n/a | trim step `alerts` | none | none | none | keeps first 25 + deadline floor | none | `src/farmbench/providers/prompt.ts:696-734` | source-verified |
| Floor retention | none | n/a | `truncatePromptToFloor` | none | none | none | retains dropped critical ids/tools | none | `src/farmbench/providers/prompt.ts:373-479` | source-verified |

## Trace

- **Intended behavior (design docs):** `lat.md/providers.md:61` says
  `selectPromptAlerts` "deduplicates by id with highest severity winning" and
  that `buildDayPrompt` "keeps the highest-severity alerts". `lat.md/providers.md:57`
  says the floor "retains dropped critical alerts with enabling tools".
- **Actual ranking:** `alertPriority` returns 0 for `high`, 1 for `medium`,
  2 for `low`, and 3 for anything else. `critical` is not handled, so it falls
  to 3 — ranked *last*, after `low`.
- **Downstream use:** the same comparator orders `observation.alerts`
  (`observe.ts:3516-3519`), `selectPromptAlerts` (`prompt.ts:280-283`) and the
  enabling-tool front-loading in `visibleToolNames` (`prompt.ts:339-343`).
- **Critical alerts do exist:** `src/farmbench/engine/zone-observability.ts:686`
  and `:701` emit `severity: 'critical'` for zone-stress and pen-health alerts.
- **Partial mitigation:** `truncatePromptToFloor` filters by `isCriticalAlert`
  (which *does* include `critical`) rather than by rank, so once the floor path
  runs, dropped critical alerts are re-listed with ids and enabling tools
  (`prompt.ts:383-423`, `895-903`). This mitigation only applies on the
  `minPromptChars` floor path, not to the ordinary 25-alert trim.

## Conclusion

Partially functional. The ceiling is enforced (25 + deadline floor) and the
floor path retains critical payloads, but severity ordering is wrong for
`critical`, so under a busy observation the critical alert is the first to be
trimmed and its enabling tool is pushed to the back of the tool slice.
