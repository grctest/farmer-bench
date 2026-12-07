# Stage: notice cap (25)

Whether the 25-notice prompt cap prioritizes severity/actionability rather than
insertion order.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Observation notice cap | notice records | n/a | `buildObservationTail` | none | none | none | 100-notice cap, actionable first | none | `src/farmbench/engine/observe-views.ts:3508-3542` | source-verified |
| Prompt notice trim | none | n/a | trim step `notices` | none | none | none | newest 25 | none | `src/farmbench/providers/prompt.ts:688-695` | source-verified |

## Trace

- **Intended behavior:** the test brief (prompt section 3, item 3) requires the
  25-notice cap to prioritize severity, not insertion order.
  `lat.md/providers.md:59` states "The notice cap retains actionable notices
  first", and `lat.md/providers.md:61` states "Notices are capped at the newest
  25." These two doc statements describe different layers and read as
  contradictory without that context.
- **Actual at observation layer:** `buildObservationTail` sorts notices by id,
  keeps all actionable notices (priority pond notices first) up to
  `MAX_OBSERVED_NOTICES = 100`, then fills remaining room with passive notices
  (`observe-views.ts:3508-3541`). This is the actionable-first behavior.
- **Actual at prompt layer:** the `notices` trim step is
  `value.notices.slice(-25)` — purely the newest 25 by array order (which is
  id-sorted, not severity-sorted). It does not consult enabling tools or
  severity. So the 25-cap can drop an older actionable notice in favor of newer
  passive ones.

## Conclusion

Partially functional. The 100-cap is actionable-first, but the prompt-level
25-cap is insertion/id order, not severity. Reported as F46-2.
