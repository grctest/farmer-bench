# Stage 6 - Late-activating seams

## Contract

A critical alert from a domain that only becomes active late in the season must
still reach the merged list.

## What works (source-verified)

- Every feed is a pure function of the current `FarmState`, evaluated on every
  `buildObservation` call (`observe-views.ts:4386-4455`;
  `observe-alerts.ts:2788-2817`). There is no snapshot or cached feed list, so
  a domain that activates in month 8 contributes its alerts in month 8.
- Feed functions are keyed on state presence, e.g. `apiaryAlerts`,
  `poultryAlerts`, `manureAlerts`, `landEnterpriseAlerts`, so activation is
  exactly what turns them on.
- The observation is rebuilt per state identity
  (`engine/observe.ts#cachedObservation:741-760`), so a phase advance that
  activates a domain produces a fresh list.

## What is broken or missing

- **A-04 (Medium):** the late-seam alerts that depend on weather or the run
  seed are computed with neutral inputs in the provider prompt path
  (`providers/prompt.ts:520` -> `observe-views.ts:4427,4437-4438`), so the
  inline view can mis-rank or omit them even though the tool path is correct.
- **A-02 (Medium):** a late-domain zone `critical` enters as `high`, so it does
  not outrank earlier high alerts by severity (only by id)
  (`realism/zone-observation.ts:45-50`).
- No test asserts a late-domain critical alert reaches the merged list; the
  available alert tests were not executed in this batch.

## Evidence

| Claim | Source |
| --- | --- |
| Feeds recomputed from state | `observe-views.ts:4386-4455`; `observe-alerts.ts:2788-2817` |
| Fresh per state identity | `observe.ts:741-760` |
| Seedless prompt | `providers/prompt.ts:520` |
| Zone downgrade | `realism/zone-observation.ts:45-50` |

Late-seam behavior in a seeded season: **not re-probed**.
