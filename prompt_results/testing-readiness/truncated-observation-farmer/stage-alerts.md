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
  2 for `low`, and 3 for anything else. A `critical` value would fall to 3 -
  ranked *last*, after `low` - but no current producer emits it (see below).
- **Downstream use:** the same comparator orders `observation.alerts`
  (`observe.ts:3516-3519`), `selectPromptAlerts` (`prompt.ts:280-283`), the
  enabling-tool front-loading in `visibleToolNames` (`prompt.ts:339-343`) and
  the per-domain cap `capAlertsByPriority` (`observe-alerts.ts:3483-3493`).
- **Critical alerts at the boundary (corrected):** `AlertObservation.severity`
  is `EventState['severity']`, i.e. `'low' | 'medium' | 'high'`
  (`src/farmbench/engine/state/record-state.ts:136`). The zone-stress,
  pen-health and withdrawal alerts are `ZoneAlert`s that do use
  `severity: 'critical'` (`src/farmbench/engine/zone-observability.ts:481,594,656,686,701`),
  but `zoneBriefingAlerts` maps them to `AlertObservation` `high`/`medium`/`low`
  before ranking (`src/farmbench/engine/realism/zone-observation.ts:41-51`).
  The mis-ranking is therefore **latent**, not reachable today (F46-1 was
  re-graded High -> Low).
- **Partial mitigation:** `truncatePromptToFloor` filters by `isCriticalAlert`
  (which *does* include `critical`) rather than by rank, so once the floor path
  runs, dropped critical alerts are re-listed with ids and enabling tools
  (`prompt.ts:383-423`, `895-903`). This mitigation only applies on the
  `minPromptChars` floor path, not to the ordinary 25-alert trim.

## Conclusion

Functional for current severities. The ceiling is enforced (25 + deadline
floor) and the floor path retains critical payloads; `high` alerts rank first.
The `alertPriority` gap for an unhandled `critical` severity remains a latent
Low-severity robustness risk if a future producer emits that value.
