# Stage 4 — Severity order

**Question:** confirm critical alerts are not pushed below lower-severity alerts by the merge or a later sort.

## The comparator

```ts
const ALERT_SEVERITY_PRIORITY: Readonly<Record<string, number>> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export function alertPriority(alert: AlertObservation): number {
  return ALERT_SEVERITY_PRIORITY[alert.severity ?? ''] ?? 4;
}
```
(`src/farmbench/engine/observe-alerts.ts:4674-4684`)

The final sort is `alertPriority(left) - alertPriority(right) || byId(left, right)` (`src/farmbench/engine/observe.ts:4684-4687`), and `byId` is code-unit order (`observe-alerts.ts:4722-4727`). Critical (0) sorts ahead of high (1), medium (2), low (3) and unknown (4). `mergeAlertsById` prefers the *lower* priority number when ids collide (`observe-alerts.ts:4694-4702`), so merging also preserves the highest severity.

## What works

- No later sort reverses the order. The provider's `selectPromptAlerts` sorts with the same `alertPriority`/id pair (`src/farmbench/providers/prompt.ts:282-290`), the prompt's alert trim step slices from the front of that sorted list (`prompt.ts:710-747`), and the web Journal's `orderAlerts` uses the same band table (`src/_astro/src/game/alert-order.ts:11-16,47-57`).
- The tail fan-in is sorted before its merge (`observe-views.ts:5103-5106`), and the final list is sorted after its merge (`observe.ts:4684-4687`), so map insertion order never leaks.
- `criticalAlertsDropped`, `droppedCriticalAlertIds` and `droppedCriticalEnablingTools` are published on the prompt window when trimming drops rows (`prompt.ts:727-743`, `908-916`, `927-936`).

## What is broken or missing

### F-02 (High) the severity type cannot represent `critical`

`AlertObservation.severity` is declared as `EventState['severity']` (`src/farmbench/engine/observe.ts:2012`), which is `'low' | 'medium' | 'high'` (`src/farmbench/engine/state/record-state.ts:131`). But `zoneBriefingAlerts` emits `critical` at runtime by casting:

```ts
severity:
  alert.severity === 'critical'
    ? ('critical' as NonNullable<AlertObservation['severity']>)
    : alert.severity === 'warn' ? ('medium' as const) : ('low' as const),
```
(`src/farmbench/engine/realism/zone-observation.ts:50-55`)

So the published type is a lie for the most important severity. Consumers have to cast again to handle it: `src/farmbench/providers/prompt.ts:270-276` and `src/farmbench/runner/dispatcher-transcript.ts:208-214`. The web client's rank table already includes `critical` (`src/_astro/src/game/alert-order.ts:11-16`), confirming the runtime value is real. Any future typed consumer that trusts the union (an exhaustive `switch`, a schema generator, the provider API types) will silently treat a critical alert as impossible.

**Fix:** declare `export type AlertSeverity = EventState['severity'] | 'critical'` in `src/farmbench/engine/observe.ts`, use it for `AlertObservation.severity`, type `ALERT_SEVERITY_PRIORITY` as `Record<AlertSeverity, number>`, and delete the three casts.

### F-12 (Low) unknown severities sink below `low` without a compile error

`ALERT_SEVERITY_PRIORITY` is `Record<string, number>` and `alertPriority` falls back to `4` for anything unknown (`observe-alerts.ts:4674-4684`). A new severity (or a raw zone `info` value leaking past the mapping) ranks below `low`, at the bottom of every list, with no type error.

**Fix:** key the table by the closed `AlertSeverity` union and make the fallback unreachable (default to `medium` or throw in development).

### F-13 (Low) `isCriticalAlert` collapses `high` and `critical`

`isCriticalAlert` returns true for `high` or `critical` (`src/farmbench/providers/prompt.ts:270-276`). The truncation floor then keeps `observation.alerts.filter(isCriticalAlert).slice(0, 8)` (`prompt.ts:441-457`). Because the list is sorted, a true `critical` always precedes `high`; but with nine or more critical/high rows, the eighth slot can be a routine `high` alert while a ninth `critical` is pushed into `droppedCritical`. The same predicate decides `criticalAlertsDropped` (`prompt.ts:728`) and `droppedCriticalEnablingTools` (`prompt.ts:908-916`), so the counters mix the two tiers.

**Fix:** rank `critical` strictly above `high` when choosing the floor (e.g. reserve the first 4 slots for `critical`, then fill with `high`), and report the two counts separately.

## Verifying the prompt's suspicion

The prompt suspected that `zoneBriefingAlerts` "downgrades zone `critical` to `high`". This is **refuted**: the mapping at `zone-observation.ts:50-55` preserves `critical` (via the cast) and only maps `warn → medium`, `info → low`. The unit test `tests/unit/engine/wave4-observation-fixes.test.ts:96-123` asserts exactly that critical survives with its cause chain. The defect is the *type* (F-02), not a downgrade.

The prompt also suspected that a critical "can tie with routine high alerts". In the comparator it cannot: critical is 0, high is 1. The only place the two tiers are treated alike is the prompt's `isCriticalAlert` floor (F-13).

Docs: `lat.md/tools.md#Observations` (line 33) says the observation merges alerts; `lat.md/design-decisions.md#Hash order` (line 43-45) fixes the sort order as code-unit based.
