# Stage 4 - Severity order

## Contract

Critical alerts must not be pushed below lower-severity alerts by the merge or a
later sort.

## What works (source-verified)

- The comparator `alertPriority(left) - alertPriority(right) || byId(left,
  right)` is applied in `allAlerts` (`observe-views.ts:4452-4455`) and again
  after the final merge (`observe.ts:3969-3972`). Higher severity always sorts
  first; ties are deterministic by id.
- The prompt applies the same ranking and additionally de-duplicates
  (`providers/prompt.ts#selectPromptAlerts:277-293`).

## What is broken or missing

- **A-02 (Medium):** no merged alert can carry severity `critical`.
  `AlertObservation.severity` is `EventState['severity']` =
  `'low' | 'medium' | 'high'` (`engine/observe.ts:1699`;
  `state/record-state.ts:136`), and the only producer of a raw `critical` -
  `ZoneAlert` (`zone-observability.ts:481`) - is downgraded to `high` by
  `zoneBriefingAlerts` (`realism/zone-observation.ts:45-50`). `alertPriority`'s
  `critical: 0` bucket and `isCriticalAlert`'s `'critical'` cast
  (`providers/prompt.ts:266-270`) are therefore only reachable through a value
  outside the declared type.
- Consequence: a zone critical and a routine `high` alert tie at priority 1 and
  are ordered by id, so the zone alert can appear after unrelated high alerts.
  The wake path is unaffected because it reads raw `ZoneAlert`s
  (`realism/zone-observation.ts:89-104`), but the observation's ordering does
  not distinguish them.

## Evidence

| Claim | Source |
| --- | --- |
| Comparator applied twice | `observe-views.ts:4452-4455`; `observe.ts:3969-3972` |
| Severity union | `observe.ts:1699`; `record-state.ts:136` |
| Zone downgrade | `realism/zone-observation.ts:45-50` |
| Priority map | `observe-alerts.ts:4065-4075` |

Live severity distribution: **not re-probed**.
