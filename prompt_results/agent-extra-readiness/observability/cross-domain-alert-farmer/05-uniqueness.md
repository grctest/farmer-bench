# Stage 5 — Uniqueness

**Question:** confirm duplicate ids are collapsed without losing distinct alerts.

## The dedupe authority

```ts
export function mergeAlertsById(
  alerts: readonly AlertObservation[],
): AlertObservation[] {
  const merged = new Map<string, AlertObservation>();
  for (const alert of alerts) {
    const existing = merged.get(alert.id);
    if (existing === undefined || alertPriority(alert) < alertPriority(existing)) {
      merged.set(alert.id, alert);
    }
  }
  return [...merged.values()];
}
```
(`src/farmbench/engine/observe-alerts.ts:4690-4704`)

Semantics:

- key = `id`;
- winner = highest severity (lowest priority number);
- tie = **first row in fan-in order**;
- output order = first insertion order of each id (later re-sorted by `alertPriority`/id at `observe.ts:4684-4687`).

It runs on the tail fan-in (`observe-views.ts:5107`) and again on the final list (`observe.ts:4679`). `domainObservationAlerts` also merges its own rows before returning (`observe-alerts.ts:3302`). The provider prompt de-dupes a third time with `uniqueBy` after sorting (`src/farmbench/providers/prompt.ts:282-290`), and the web Journal de-dupes by `kind:id` (`src/_astro/src/game/alert-order.ts:28-36,47-57`).

## What works

- Identical ids with different severities collapse to the highest severity: covered by `tests/unit/engine/wave4-observation-fixes.test.ts:127-149` (`mergeAlertsById([low, other, high])` keeps `high`).
- Duplicate event ids in a real observation collapse to one row: same file lines 151-175.
- Distinct ids are never removed by the merge itself, so the common case ("several alerts, all different ids") is preserved exactly.

## What is broken or missing

### F-06 (Medium) distinct alerts sharing an id lose one

`herd:heat_window:<herdId>:<day>` is produced by both `environmentalReadinessAlerts` (`src/farmbench/engine/observe-alerts.ts:1770`) and `domainObservationAlerts` (`observe-alerts.ts:3150`) for the same feedlot herd and hot day. Same id, same `high` severity, different message. `mergeAlertsById` keeps the first and silently discards the second. Dedupe by id assumes ids are globally unique per *event*, but two independent producers can name the same event.

The same risk exists across modules: the id template inventory shows `apiary_taint`, `apiary_hold`, `scheduled`, `obligation` and `WITHDRAWAL_ACTIVE` repeated in more than one producer. Most are separated by container or mutually exclusive branches (verified: `WITHDRAWAL_ACTIVE:<herd>` is branched at `zone-observability.ts:696-726`; `apiary_*` rows in `observe.ts:4496/4503` are apiary view rows, not alerts), but `herd:heat_window` is a real collision today.

**Fix:** namespace ids by owner or centralize the heat-window computation in one helper.

### F-07 (Medium) informational rows are re-emitted forever

`buildZoneAlerts` is documented as "Briefing deltas" (`src/farmbench/engine/zone-observability.ts:558`), but it recomputes from full history and never acknowledges anything:

- `ZONE_COMPLETE` for every `zoneProgress` entry at 100% on every order, including orders that completed days ago (`zone-observability.ts:561-589`; `zoneProgress` persists on the order and is not cleared on completion, `src/farmbench/engine/scheduler/work-orders.ts:1190-1209`);
- `FLOWER_CUT_STATUS` for every zone holding flower lots (`zone-observability.ts:623-659`);
- `apiary_taint` / `apiary_hold` for every colony on every read (`observe-alerts.ts:2735-2785`).

These are distinct ids, so dedupe does not help; they accumulate over the season and consume prompt slots, prompt bytes and transcript bytes. The doc's "delta" claim is not what the code delivers.

**Fix:** emit transition rows only (persist a last-seen phase/day stamp per id, or filter to orders whose completion tick is in the current phase), or move status rows out of `alerts` into a status view.

### Semantic duplicates with different ids

The same condition can surface twice under different ids: a herd under treatment produces `withdrawal:<herdId>` from `domainObservationAlerts` (`observe-alerts.ts:3174`, `medium`) and `WITHDRAWAL_ACTIVE:<herdId>` from `zoneBriefingAlerts` (`zone-observability.ts:699`, `critical`). Both are legitimate but they describe one condition; a strict "one row per condition" contract would need a shared semantic key. This is informational, not filed as a separate finding.

## Assessment

Duplicate ids collapsed: **yes**. Highest severity wins: **yes**. Distinct alerts preserved: **not guaranteed** (F-06). List stable over the season: **no** (F-07). The prompt-side suspicion that duplicates crowd out distinct alerts is confirmed only through the shared-id collision and permanent repeats, not through duplicate ids surviving the merge.
