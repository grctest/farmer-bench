# Stage 3 - Fan-in

## Contract

Trace how `buildObservation` merges the feeds into one alert list.

## What works (source-verified)

- `allAlerts` is assembled and sorted by `alertPriority` then `byId`
  (`observe-views.ts:4386-4455`).
- `buildObservation` merges `[...allAlerts, ...cashFlowAlerts,
  ...domainObservationAlerts(state, options.seed), ...copperRiskAlerts(state)]`
  and re-sorts with the same comparator (`engine/observe.ts:3964-3972`).
- `alertPriority` maps `critical:0, high:1, medium:2, low:3`, unknown/missing
  to 4 (`observe-alerts.ts:4065-4075`); `byId` is code-unit ordering
  (`observe-alerts.ts:4082-4087`; `core/canonical.ts:213-215`).
- The sort is a total, deterministic order for distinct ids, so the same state
  always produces the same list order.

## What is broken or missing

- **A-01 (Medium):** the merge is a plain concatenation - there is no id set or
  `Map` anywhere in `buildObservation` (`observe.ts:3964-3972`). Uniqueness is
  only restored later for the model by
  `providers/prompt.ts#selectPromptAlerts` (277-293), so `get_observation`
  can return duplicate ids while the prompt silently collapses them.
- **A-02 (Medium):** the severity scale is not consistent across feeds - zone
  `critical` becomes `high` (`realism/zone-observation.ts:45-50`), while other
  feeds use `high` directly; `alertPriority`'s `critical` bucket is
  unreachable from a typed `AlertObservation` (see Stage 4).
- **A-05 (Low):** the merged list is uncapped; only the prompt caps it at
  `MAX_PROMPT_ALERTS = 25` with an 8-row deadline floor
  (`providers/prompt.ts:217-222,704-737`). `get_observation` can return the
  full fan-in.
- **A-03 (Medium):** the enabling-tool normalization happens before three feeds
  are appended, so those feeds' hints bypass it
  (`observe-views.ts:4440-4451`; `observe.ts:3964-3972`).

## Evidence

| Claim | Source |
| --- | --- |
| Merge and sort | `observe-views.ts:4386-4455`; `observe.ts:3964-3972` |
| Priority mapping | `observe-alerts.ts:4065-4087` |
| No dedup | `observe.ts:3964-3972`; `prompt.ts:277-293` |
| Prompt cap | `prompt.ts:217-222,704-737` |

Merged list in a live run: **not re-probed**.
