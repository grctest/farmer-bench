# Findings and fixes

Severity counts: **4 Medium, 1 Low** (5 findings). Source-verified only; no
dispatcher probe was run in this batch (`verification.md`).

## Medium

### A-01 - The observation alert list is never de-duplicated

- **Evidence:** `src/farmbench/engine/observe.ts:3964-3972` concatenates
  `allAlerts`, `cashFlowAlerts`, `domainObservationAlerts` and
  `copperRiskAlerts` and sorts; there is no id set or `Map`. The prompt alone
  de-duplicates (`providers/prompt.ts#selectPromptAlerts:277-293`).
- **Impact:** `get_observation` can show the same alert id twice (with different
  messages/tools), while the prompt shows one - the two surfaces disagree and
  counts/hashes are inflated.
- **Fix:** merge through a `Map<id, AlertObservation>` (highest severity wins,
  deterministic tie-break) in `buildObservation`, and add an alert-id
  uniqueness invariant.

### A-02 - No merged alert can carry severity `critical`

- **Evidence:** `AlertObservation.severity` is `EventState['severity']` =
  `low | medium | high` (`engine/observe.ts:1699`;
  `engine/state/record-state.ts:136`). The only raw `critical` producer is
  `ZoneAlert` (`engine/zone-observability.ts:481`), and
  `realism/zone-observation.ts#zoneBriefingAlerts:45-50` downgrades it to
  `high`. `alertPriority`'s `critical: 0` bucket
  (`observe-alerts.ts:4065-4075`) and `isCriticalAlert`'s cast
  (`providers/prompt.ts:266-270`) are unreachable through the type.
- **Impact:** the documented "critical outranks warnings" guarantee is vacuous;
  a zone critical ties with every other `high` alert and is ordered by id.
- **Fix:** widen `AlertObservation.severity` to include `critical` (or add a
  `critical: boolean`), stop downgrading zone criticality, and add a ranking
  test.

### A-03 - Inferred enabling tools are not validated

- **Evidence:** `observe-views.ts:4440-4451` sets `enablingTool` from
  `typed.enablingTool ?? salesAlertEnablingTool ?? requires ?? message regex`
  with no `validateRegisteredToolReference`; `cashFlowAlerts`,
  `domainObservationAlerts` and `copperRiskAlerts` are appended afterwards
  (`observe.ts:3964-3972`).
- **Impact:** an agent can be pointed at a tool name that does not exist
  (`UNKNOWN_TOOL`), contradicting the phantom-tool guarantee in
  `tools.md#Tool contracts and perception`.
- **Fix:** normalize through `resolveEnablingTool` /
  `validateRegisteredToolReference` (drop or alias failures) for the whole
  merged list, after all feeds are appended.

### A-04 - Seed- and weather-dependent alert feeds degrade in the prompt path

- **Evidence:** `providers/prompt.ts#buildDayPrompt:520` calls
  `cachedObservation` without `seed`; `observe-views.ts:4427` calls
  `pestForecastAlerts(state, options.seed)` and 4437-4438 calls
  `environmentalReadinessAlerts(state, todayWeather)` with undefined inputs
  (weather returns undefined without a seed, `engine/weather.ts:2042`).
- **Impact:** the inline alert list the model sees each round is computed from
  neutral weather and no seed, while `get_observation` uses the run seed -
  late-seam alerts can be wrong or missing in the prompt.
- **Fix:** pass the run seed into `cachedObservation` from `buildDayPrompt`
  (see the observation-surface audit F-01).

## Low

### A-05 - The observation alert list is uncapped

- **Evidence:** no cap in `engine/observe.ts:3964-3972`; the prompt caps at
  `MAX_PROMPT_ALERTS = 25` with an 8-row deadline floor
  (`providers/prompt.ts:217-222,704-737`).
- **Impact:** `get_observation` can return an unbounded list; a burst inflates
  the tool result and any hash.
- **Fix:** apply a bounded, severity-first cap with a dropped-count disclosure
  in the observation itself (the prompt would then be a second, smaller cap).

## Verified negatives (suspicions that did not reproduce)

- Severity ordering is not broken by a later sort: the same comparator is
  applied after the merge, and it is deterministic
  (`observe-views.ts:4452-4455`; `observe.ts:3969-3972`).
- Late-activating domains are not frozen out by a snapshot: every feed is
  recomputed from current state on every build
  (`observe-views.ts:4386-4455`; `observe.ts:741-760`).
- The prompt does collapse duplicate ids without losing distinct alerts
  (`providers/prompt.ts:277-293`); the gap is that the observation does not.
