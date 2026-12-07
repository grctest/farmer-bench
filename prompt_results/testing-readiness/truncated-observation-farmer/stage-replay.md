# Stage: truncated-view replay

Whether the truncated view is preserved for replay so a dropped item can be
audited after the fact.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Window record | none | n/a | `PromptWindow` | none | none | carried on transcript entry | dropped ids/tools/sections | none | `src/farmbench/providers/prompt.ts:54-96` | source-verified |
| Content hash | none | n/a | `promptContentHash` option | none | none | recorded | hash of prompt | none | `src/farmbench/providers/prompt.ts:931-933` | source-verified |
| Transcript entry | none | n/a | `TranscriptEntry` | none | none | persisted attempt evidence | prompt fingerprint, error code | none | `src/farmbench/providers/session.ts` (via `ProviderDayResult`) | source-verified |
| Bounded tool result | none | n/a | `boundToolResultData` | none | none | digest + preview | critical preview | none | `src/farmbench/runner/dispatcher-transcript.ts` | source-verified |

## Trace

- **Window record:** `PromptWindow` exposes `alertsDropped`,
  `criticalAlertsDropped`, `droppedCriticalAlertIds`,
  `droppedDeadlineAlertIds`, `droppedCriticalEnablingTools`,
  `unobservableCriticalAlerts`, `trimmedSections` and `truncated`
  (`prompt.ts:54-96`), so a truncated view is described structurally rather than
  only as a shorter string.
- **Deduplication:** `droppedCriticalEnablingTools` is built from a `Set` and
  sliced to `MAX_DROPPED_CRITICAL_ALERT_IDS` (`prompt.ts:895-903`), matching the
  doc claim that ids are deduplicated.
- **Replay:** transcript entries carry prompt fingerprints and error codes into
  the attempt manifest; `boundToolResultData` attaches a canonical digest so a
  truncated preview remains auditable against the original payload
  (`lat.md/runner-internals.md:13`).
- **Limit:** runtime replay was not exercised (not re-probed).

## Conclusion

Fully functional by source reading: the truncation decision and its dropped
payload are recorded, not just applied.
