# Stage 3 — Fan-in

**Question:** trace how `buildObservation` merges the many alert feeds into one alert list.

## Dataflow

```
state (settled FarmState)
  └─ buildObservation(state, options)                       observe.ts:4013
       ├─ buildObservationContext(state, options)           observe-views.ts:4494
       │    └─ todayWeather = weatherForStateRead(options.seed, …)
       ├─ buildObservationTail(state, options, context)     observe-views.ts:4896
       │    ├─ alerts            = active events + work-order rows     4904-4981
       │    ├─ zoneAlerts        = zoneBriefingAlerts(state)            5034
       │    ├─ alertFanIn       = 40+ feeds                             5036-5090
       │    │    └─ map: infer enablingTool from explicit | sales map |
       │    │            requires | /call <tool>/ regex                  5091-5102
       │    │    └─ sort(alertPriority, id)                             5103-5106
       │    └─ allAlerts        = mergeAlertsById(alertFanIn)           5107
       ├─ v6 = v6ObservationViews(state, seed)              4020   ← shadow channel
       └─ returned Observation.alerts =
            mergeAlertsById([ allAlerts, cashFlowAlerts,
                              domainObservationAlerts(state, seed),
                              copperRiskAlerts(state) ])               4679-4683
            .sort(alertPriority, id)                                   4684-4687
```

## What works

1. **Single merge point.** `mergeAlertsById` (`src/farmbench/engine/observe-alerts.ts:4686-4704`) collapses duplicate ids, keeping the highest-severity row and the first row on a severity tie. It is applied at both the tail fan-in (`observe-views.ts:5107`) and the final list (`observe.ts:4679`), so the merged list **is** de-duplicated in `buildObservation`. The prompt's suspicion that it is never de-duplicated is refuted.
2. **Total deterministic order.** The final sort compares `alertPriority` first and `byId` second (`observe.ts:4684-4687`), and `byId` uses `compareCodeUnits` (`observe-alerts.ts:4722-4727`) rather than locale collation, matching `lat.md/design-decisions.md#Hash order` (line 45: observation codes sorted by code units). Ties are impossible for distinct ids, so the order is total and replay-stable.
3. **Later stages keep the order.** The provider prompt re-ranks with the same comparator (`src/farmbench/providers/prompt.ts:282-290`, `338-341`) and the web Journal re-ranks with the same severity bands (`src/_astro/src/game/alert-order.ts:11-16`).
4. **Enabling tools resolved where declared.** Feeds that call `finalizeAlert` (e.g. `environmentalReadinessAlerts`, `enterpriseAlerts`, `domainObservationAlerts`) resolve aliases and validate against the live registry via `resolveEnablingTool`/`validateRegisteredToolReference` (`observe-alerts.ts:4652-4672`). The fan-in's own map only fills in a missing hint.

## What is broken or missing

### F-05 (Medium) no bounded slice for alerts

Notices are capped in the observation: `MAX_OBSERVED_NOTICES = 100` (`observe-views.ts:30`), with an actionable-first slice, pond priority and a published `noticesDropped` count (`observe-views.ts:5200-5234`). Alerts have no equivalent: `Observation.alerts` is declared as an unbounded array (`observe.ts:3432`) and the merge/sort never slices. The only caps are downstream:

- the provider prompt keeps at most 25 (`MAX_PROMPT_ALERTS`, `prompt.ts:221-222`, trim step at `710-747`),
- the dispatcher bounds the whole tool result at `MAX_TOOL_RESULT_BYTES` (512 KiB, `src/farmbench/runner/limits.ts`) and, when truncating, keeps only alerts whose severity is `high` or `critical` (`decisionCriticalPreview`, `src/farmbench/runner/dispatcher-transcript.ts:199-221`).

So in a busy late-season run a `medium` zone warning (a `warn`-level `ZONE_STRESS_ALERT` maps to `medium`) can be silently dropped from the agent-visible `get_observation` result while lower-value data survives elsewhere. The observation also grows monotonically because several feeds are permanent (F-07), which makes the cap question practical, not theoretical.

**Fix:** add `MAX_OBSERVED_ALERTS` beside `MAX_OBSERVED_NOTICES` in `src/farmbench/engine/observe-views.ts`, slice severity-first after `mergeAlertsById`, publish `alertsDropped`, and extend `decisionCriticalPreview` to retain deadline-bearing `medium` alerts.

### F-06 (Medium) a cross-feed id collision silently drops one distinct alert

`herd:heat_window:<herdId>:<day>` is emitted twice for a feedlot herd:

- `environmentalReadinessAlerts` at `src/farmbench/engine/observe-alerts.ts:1770` (message "feedlot heat window: forecast tMax … prepare shade and water"),
- `domainObservationAlerts` at `src/farmbench/engine/observe-alerts.ts:3150` (message "feedlot heat window in N day(s) …").

Both are `high`. `mergeAlertsById` keeps the first on a tie, so one of the two messages disappears from the merged list. The same template is also used for layers at line 1740, so a future layer-domain producer would collide the same way. This is the real form of "duplicates crowd out distinct ones": it is not duplicate ids surviving, it is distinct alerts sharing an id.

**Fix:** namespace ids by owner (`env:herd:heat_window:…` vs `domain:herd:heat_window:…`) or compute the heat window once in a shared helper and call it from both feeds.

### F-08 (Medium) `delayed` observability does not withhold current-day alerts

`applyObservability` for `delayed` filters notices by date, blanks postings and events, and filters alerts by `expiresAtTick` only:

```ts
alerts: observation.alerts.filter(
  (alert) => alert.expiresAtTick === undefined || alert.expiresAtTick <= observation.tick,
)
```
(`src/farmbench/runner/observability.ts:226-230`)

`lat.md/providers.md#Fidelity and perturbation` (line 63) says `delayed` "strips current-day notices, postings and events and keeps only expired alerts". In practice almost every alert (zone, domain, herd, field) has no `expiresAtTick`, so it survives and current-day alerts leak through the delayed view. The delayed level therefore changes less than documented.

**Fix:** either stamp a day/year on `AlertObservation` and filter by it in `applyObservability`, or drop alerts without `expiresAtTick` in delayed mode and update the doc if that is intended.

## Assessment

Fan-in live: **yes**. Severity order preserved through the merge: **yes** (see stage 4). Duplicate ids collapsed: **yes**. Distinct alerts protected: **not fully** (F-06). Bounded: **no at the observation layer** (F-05).
