# Verification

Run identity: seed 1 (repeats 2, 3), ruleset `realism_v1` (sole), opening `standard`, observability `full` with `noisy`/`delayed`/`missing` traced where truncation matters, livestock detail requested `herd` (engine `individual`), perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for long deadlines).

## Method

Source-only reads of observation, alert, prompt, dispatcher, tool-code and validity modules; caller checks by content search. No app, dispatcher probe, tests, lint, typecheck, `lat check` or provider was run. Prior prompt_results were not used as current truth.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Observation is a pure projection with bounded caches | read `observe.ts#buildObservation`, `#cachedObservation`, `observationCacheKey` | pass (cache keyed by state identity + options) |
| Alerts are severity-ranked and deduplicated by id | read `prompt.ts#selectPromptAlerts`, `observe-alerts.ts#alertPriority` | pass |
| Critical alerts, enabling tools and nearest deadlines survive truncation | read `truncatePromptToFloor` (375-481) | pass |
| Dropped critical alerts and tools are reported | read `droppedCriticalAlertIds`, `droppedDeadlineAlertIds`, `droppedCriticalEnablingTools` (900-932) | pass |
| Tool-name slice leads with enabling tools | read `visibleToolNames` (324-368) | pass |
| Enabling tools are validated after install | read `enabling-tool-integrity.ts`, boot callers | pass; strict variant uncalled (F12-03) |
| Delayed observability discloses withheld alerts | read `observability.ts:213-239` | **fail** (F12-02) |
| Delayed excludes current-day notices/postings/events | read same | pass |
| Missing level corrects counts and notes omission | read `observability.ts:242-275` | pass |
| Missing level does not drop core alerts/deadlines | read the same function (only fields, herds, work orders, notices) | pass |
| Noisy level adds an ambiguous alert without a fake tool | read `ambiguousAlerts` | pass |
| Forced-window enabling tool is actionable when raised | read `scoring.ts:1859-1906`; `invoke-guards.ts#isTerminatedCallBlocked` | **fail** (F12-01) |
| Domain refusals stay retryable | read `tool-codes.ts#classifyToolError`, `DOMAIN_REJECTION_CODES` | pass |
| Tool result bounding keeps a critical preview | read `dispatcher-transcript.ts#boundToolResultData`, `#decisionCriticalPreview`, `runner/limits.ts` | pass |
| Duplicate notices are stable | read `core/ids.ts#uniqueNoticeId`, `#stableNoticeId`; `invariants-notice-dedup.ts` | pass (summary check opt-in) |
| Advisory projections do not mutate | read forecast and projection helpers | pass |
| Year boundary keeps deadlines and notices | read `namedDeadlines`, absolute-day helpers | pass |
| `buildBriefing` has a caller | grep | **none** (F12-03) |

## Replay and year-boundary assertions (source-derived)

- Alerts are derived, not persisted, so a replay recomputes the same list from the same state; no alert can double-count.
- Notices carry stable ids; a re-emitted event key yields the same id (`assertNoticeStableIdReemission` under `FARMBENCH_VALIDATE_SUMMARY`).
- Across day 365, deadline arithmetic uses year-aware absolute days (`daysUntilYearDay`, `absoluteRunDay`), and the underlying stamps are unchanged.

## Authorized probe evidence

None. No probe was authorized.

## Not re-probed

- Actual provider prompts, truncation outcomes and token counts.
- `noisy`/`delayed`/`missing` transforms on a real run.
- 365/730-day hashes.
- Runtime absence of harness faults on a second run.
