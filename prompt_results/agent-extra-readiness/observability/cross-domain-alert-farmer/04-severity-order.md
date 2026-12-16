# Stage 4 - Severity order

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- One comparator orders the merge: `src/farmbench/engine/observe-alerts.ts#alertPriority`
  over `ALERT_SEVERITY_PRIORITY = {critical: 0, high: 1, medium: 2, low: 3}`,
  default 4 for a missing/unknown severity (observe-alerts.ts:4675-4685).
- It is applied once at the fan-in (observe.ts:4683-4686), so later feeds cannot push a critical below a low by concatenation order.
- The prompt applies the same idea again when selecting alerts
  (`selectPromptAlerts` dedupes by id with highest severity winning,
  prompt.ts:282-320), so severity survives into the prompt.

## What is broken or missing

- `AlertObservation.severity` is typed as `EventState['severity']`
  (observe.ts:2012) - the event vocabulary `low | medium | high` - so a feed cannot actually emit `critical` even though the comparator ranks it. The top rank is unreachable through the type.
- `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` explicitly downgrades a zone `critical` to `high` (zone-observation.ts:41-46), so the most severe zone alert ties with routine high alerts.
- Ties are broken by id, which groups ids of the same family; a late-domain critical with an unlucky id can sort after many high rows.

## Fix

- Widen the severity type to include `critical` (or add a separate `critical: boolean`), stop downgrading in `zoneBriefingAlerts`, and break ties within a rank by deadline then recency rather than id.
