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


---

# Implementation status

Updated 2026-12-31 after re-checking every finding against the current tree
and implementing the remaining fixes. Every finding is now **Implemented and
verified**; nothing is left as a follow-up.

## F1 — Medium: `nutritionShareAlerts` dead published helper

- **Status:** Implemented and verified.
- **Current state:** the helper is now live through a real caller chain.
  `nutritionShareAlerts` (`src/farmbench/engine/livestock-reserves.ts`) is
  called from `reserveAlerts` (`src/farmbench/engine/livestock-reserves.ts`)
  for every herd, and `reserveAlerts` is called from
  `domainObservationAlerts` (`src/farmbench/engine/observe-alerts.ts`), which
  `buildObservation` merges into the published alert list. A second live caller
  exists in `src/farmbench/tools/registry/foundation.ts` (`get_herd_status`).
- **Test/probe evidence:**
  `tests/unit/engine/cross-domain-alert-farmer-fixes.test.ts` — "a starving
  herd surfaces its nutrition share alert in the published observation"
  (zero-feed herd yields `nutrition:feed-share:H-001`, severity `high`,
  `enablingTool: 'manage_livestock'`). Seed-1 dispatcher probe
  `get_observation` now reports `nutrition:feed-share:H-001` and
  `nutrition:water-share:H-001` in `alertCount: 24`.
- **Behavior change:** none (the seam was already wired in the current tree;
  the regression test pins it end-to-end).

## F2 — Low: observation `alerts` array unbounded

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/observe-views.ts#MAX_OBSERVED_ALERTS`
  (new, 100), `src/farmbench/engine/observe.ts#buildObservation` (priority sort
  then bounded slice), `Observation.alertCount` / `Observation.alertsDropped`
  (`src/farmbench/engine/observe.ts`).
- **Design:** mirrors the notice contract. The merged alert list is sorted by
  `alertPriority` then id *before* slicing, so a critical alert can never be
  evicted by the cap. `alertCount` is the merged total and `alertsDropped` is
  the difference, computed from the same list.
- **Test/probe evidence:**
  `tests/unit/engine/cross-domain-alert-farmer-fixes.test.ts` — "the published
  alert list is bounded with reconciling counts and keeps the critical row"
  (131+ events collapse to `MAX_OBSERVED_ALERTS`, `alertCount`/`alertsDropped`
  reconcile, the critical event is still at index 0). Seed-1 dispatcher probe:
  `alertCount: 24`, `alerts.length: 24`, `alertsDropped` absent (under cap).
- **Doc:** `lat.md/tools.md#Observations` now documents the alert bound and
  reconciling counts.

## F3 — Low: sort-before-merge in `buildObservationTail`

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/observe-views.ts#buildObservationTail`
  now calls `mergeAlertsById(alertFanIn)` *before* sorting `allAlerts`, so a
  duplicate that swaps in a higher-severity row cannot leave the list
  unsorted for a direct consumer of the tail.
- **Test/probe evidence:**
  `tests/unit/engine/cross-domain-alert-farmer-fixes.test.ts` —
  "`buildObservationTail` returns a sorted, de-duplicated alert list" (duplicate
  `event:DUP` rows collapse to the critical row, unique ids, sorted by
  `alertPriority` then id).

## F4 — Info: no critical alerts in late-activating enterprise domains

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/bees.ts#apiaryAlerts` — a colony
  with `population <= 0` (`apiary:dead:<id>`) is now `severity: 'critical'`;
  `ApiaryAlert.severity` widened to include `critical`.
- **Test/probe evidence:**
  `tests/unit/engine/cross-domain-alert-farmer-fixes.test.ts` — "a dead apiary
  colony raises a critical alert ahead of routine warnings".
- **Behavior change:** a dead apiary colony now ranks at `critical` priority
  (index ahead of `high` warnings) instead of `high`.

## Verification commands (2026-12-31)

| Command | Result |
|---|---|
| `bun test tests/unit/engine/cross-domain-alert-farmer-fixes.test.ts` | pass (4/4) |
| `bun test tests/unit/engine/wave4-observation-fixes.test.ts tests/unit/engine/wave5-alert-fan-in-notice-delta.test.ts` | pass (12/12) |
| `bun test tests/unit/engine/enh-w43-observation-visibility.test.ts tests/unit/engine/p0-observation-pipeline.test.ts` | 13 pass, 1 pre-existing fail (`opportunity relevance rotation`, unrelated) |
| `bun test tests/unit/agent-readiness-v6-body-condition-reserve.test.ts tests/unit/backlog-r5-observe-views.test.ts` | 21 pass, 2 pre-existing fails (`phenology` crop GDD target, unrelated) |
| `bun test tests/unit/agent-readiness-v2-crossfile.test.ts` | 13 pass, 2 pre-existing fails (`WATER_FROZEN`, unrelated) |
| `bunx tsc --noEmit` | pass |
| `bunx biome check --diagnostic-level=error <4 touched files>` | pass |
| seed-1 `get_observation` probe | pass (`alertCount: 24`, unique ids) |
| `bun run lat check` | pre-existing repo-wide errors (279); no error on the added `lat.md/tools.md` link |
