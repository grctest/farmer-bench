# Findings and fixes

Severity-ranked; re-derived from current source and fixed-seed probes on
2026-12-29 for
`prompts/extra-prompts/observability/06-cross-domain-alert-farmer.md`.

Legend: **High** = blocks the lens; **Medium** = broken/phantom seam a careful
agent will hit; **Low** = correctness/efficiency risk; **Info** = coverage or
already-resolved observation.

---

## F1 — Medium (dead published helper): `nutritionShareAlerts` has no live caller

- **Symbol:** `src/farmbench/engine/livestock-reserves.ts:903`
  `nutritionShareAlerts(status)`.
- **Live-caller chain:** none in `src/`. The only references are
  `tests/unit/w2-nutrition.test.ts:15,254,271`. Every other exported
  `*Alerts` helper has a call from `buildObservationTail` or
  `domainObservationAlerts` (verified by scanning every `export function
  *Alerts` in `src/farmbench/engine`).
- **Effect:** the nutrition feed-shortfall/water-shortfall alerts are produced
  only by tests; observation never emits them, so a herd whose ration is short
  is not surfaced through the alert fan-in via this helper. The observation
  has other starvation signals (e.g. `reserve:feed:*` from `reserveAlerts`),
  but this published contract is dead.
- **Fix:** either (a) wire it into the fan-in where herd nutrition status is
  available — call it from the `herdWorkAlerts`/`domainObservationAlerts`
  assembly in `src/farmbench/engine/observe-alerts.ts:3418` using the same
  nutrition status the herd detail builder computes, or (b) if the seam is
  intentionally unused, annotate it `@intentional-unwired` per
  `lat.md/engine-support.md#Effects and commands` and drop it from the
  exported alert surface.

---

## F2 — Low: observation `alerts` array is unbounded

- **Symbols:** `src/farmbench/engine/observe.ts:6549` (`alerts:
  mergeAlertsById([...]).sort(...)`) and
  `src/farmbench/engine/observe-views.ts:7670` (`allAlerts`).
- **Observed:** day-1 = 18 alerts, day-3 = 36; the list is returned in full by
  `get_observation`. There is no cap or `alertsDropped` counter, unlike
  `notices` (which has `noticeCount`/`noticesDropped` computed from the merged
  list — see `lat.md/tools.md#Observations`).
- **Effect:** bounded in practice only because the provider prompt layer
  applies `MAX_PROMPT_ALERTS = 25` by ranked severity
  (`src/farmbench/providers/prompt.ts:228,734`). A raw tool caller (dashboard,
  script, non-prompt agent) can see a list that grows with machine condition
  and seasonal feeds over a year.
- **Fix:** add a bounded alert slice in `buildObservation` mirroring notices:
  `slice(0, ALERT_SLICE_LIMIT)`, plus `alertCount`/`alertsDropped` on
  `Observation` so the count reconciles, or explicitly document the unbounded
  contract. Do not cap before sorting by `alertPriority`.

---

## F3 — Low: sort-before-merge in `buildObservationTail` can leave `allAlerts` unsorted

- **Symbol:** `src/farmbench/engine/observe-views.ts:7666-7670`
  (`.sort(...)` immediately followed by `mergeAlertsById(alertFanIn)`).
- **Why:** `mergeAlertsById` (`src/farmbench/engine/observe-alerts.ts:6058`)
  stores entries in a `Map`; on a duplicate id it replaces the *value* at the
  position of the first occurrence. If a later duplicate has a higher severity
  (lower `alertPriority` number), that slot now holds a higher-priority alert
  than elements before it.
- **Effect today:** no user-visible break — the final `buildObservation` merge
  is re-sorted (`src/farmbench/engine/observe.ts:6558-6563`). Only a consumer
  calling `buildObservationTail(...)` directly could get an unsorted
  `allAlerts`.
- **Fix:** call `mergeAlertsById` before the sort in `buildObservationTail`
  (or re-sort after `allAlerts = mergeAlertsById(...)`), matching the final
  observation contract.

---

## F4 — Info: no critical alerts exist in the late-activating enterprise domains

- **Symbols:** `src/farmbench/engine/zone-observability.ts:721,787,819,835`
  and `src/farmbench/engine/observe-views.ts:7911` are the only `critical`
  producers (zone stress, pen health, withdrawal, cash-flow wall).
  `apiaryAlerts`, `waterOpsAlerts`, `manureAlerts`, `communityAlerts` contain
  no `critical` rows (grep of `'critical'`).
- **Effect:** the "critical alert from a late-activating domain" seam can only
  be exercised through livestock (`WITHDRAWAL_ACTIVE`/`PEN_HEALTH_ALERT`) or
  the always-on cash-flow source; apiary, aquaculture and manure cannot produce
  the critical case.
- **Fix (optional):** if a critical late-domain seam is required for this lens,
  promote an existing high-severity row in a late-domain feed (e.g. apiary
  colony collapse or pond oxygen crash) to `critical` and add a test; otherwise
  record the coverage boundary.

---

## Info — the prompt's suspected seam is already resolved

The prompt asks to verify these specific suspicions; each is false in the
current tree:

| Suspected defect | Current state | Cite |
|---|---|---|
| `buildObservation` never de-duplicates | de-duplicated at `observe-views.ts:7670`, `observe.ts:6549`, `observe-alerts.ts:3731` | source + probe |
| `AlertObservation.severity` lacks `critical` | type is `EventState['severity'] \| 'critical'` | `observe.ts:2948` |
| `zoneBriefingAlerts` downgrades zone `critical` to `high` | maps `critical → 'critical'` | `realism/zone-observation.ts:59` |
| critical can tie with routine high alerts | priority `critical: 0`, `high: 1` | `observe-alerts.ts:6042` |
| duplicates can crowd out distinct alerts | id-collapse before sort, distinct rows preserved | probe: 36/36 unique |

These are recorded as passed checks, not findings.

