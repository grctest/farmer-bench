# Verification

Verification run 2026-12-29 against the current `src/` and `lat.md/` tree,
using fixed-seed `--seed 1` dispatcher probes plus static anchor checks.

## Evidence classes

- `source-verified` — file + symbol read, with the live-caller chain traced.
- `runtime-probed` — executed through `createRun`/`createSession`/`invokeTool`
  with seed `1` (the same path a provider loop uses).
- `test-backed` — pinned by an existing unit test.
- `doc-artifact-backed` — read from a committed artifact (scripted driver,
  not the live dispatcher).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller |
|---|---|---|---|---|
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | `tools/registry/observe.ts:327` `get_observation` |
| `src/farmbench/engine/observe-views.ts#buildObservationTail` | yes | yes | yes | `observe.ts:5519` |
| `src/farmbench/engine/observe-alerts.ts#alertPriority` | yes | yes | yes | `observe.ts:6561`, `observe-views.ts:7547,7668`, `providers/prompt.ts:301` |
| `src/farmbench/engine/observe-alerts.ts#mergeAlertsById` | yes | yes | yes | `observe-views.ts:7670`, `observe.ts:6549`, `observe-alerts.ts:3731` |
| `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` | yes | yes | yes | `realism/zone-observation.ts:54`, `tools/registry/observability.ts:1696` |
| `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` | yes | yes | yes | `observe-views.ts:7597` |
| `src/farmbench/engine/active-domains.ts#activeDomains` | yes | yes | yes | `tools/registry.ts:1105`, `engine/active-domains.ts:2` |
| `src/farmbench/tools/registry/observe.ts#observeToolEntries` | yes | yes | yes | `tools/registry.ts` registry assembly |
| `src/farmbench/tools/input-schema-fallbacks.ts` | yes | — | yes | `runner/dispatcher.ts` import (`PRICE_ARGS_USED_BY_TOOL`, `REJECTED_PRICE_ARG_KEYS`) |

Zero-caller alert helper found: `nutritionShareAlerts`
(`src/farmbench/engine/livestock-reserves.ts:903`) — only referenced by
`tests/unit/w2-nutrition.test.ts`.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tools.md#Observations` | yes |
| `lat.md/engine-support.md#Zones and spatial readers` | yes |
| `lat.md/simulation.md#Phase clock` | yes |
| `lat.md/state-model.md#Active domains` | yes |
| `lat.md/tool-plumbing.md#System tool groups` | yes |

## Runtime probes (all `--seed 1`)

Probe scripts were run from `/tmp/alertprobe/` (not saved into the report
folder so `probes/` stays untouched). They import the same `createRun` /
`createSession` / `invokeTool` path as the provider loop.

### P1 — exposure + baseline fan-in

`createRun({ seed: '1' })`, `createSession`, `invokeTool('get_observation', {})`:

```
available get_observation: true
code: OK status: ok
alertCount: 18
severityCounts: {"high":1,"medium":11,"low":6}
sortedByPriority: true
duplicateIds: []
```

### P2 — late-activation critical alert (day 3)

Two `end_phase`/`end_day` rolls (day 1 → day 3), then
`buy_livestock {species:'sheep', head:8}` (`OK`, `H-002`) and
`manage_livestock {action:'treat', herdId:'H-002', product:'wormer',
doseMlPerHead:4, route:'oral', withdrawalTicks:48}` (`OK`):

```
[seed1-after-late-activation] n=36 severities={"critical":1,"high":3,"medium":15,"low":17} sorted=true dupIds=[]
top5:
  critical  WITHDRAWAL_ACTIVE:H-002  enablingTool=manage_livestock
  high      biosecurity:standstill:H-002
  high      reserve:feed:H-001
  high      workwindow:smoke
  medium    farmplan:unfiled
zoneFeed 1 missingFromObservation []
```

### P3 — every alert enablingTool resolves

`validateRegisteredToolReference` over all 36 alerts:
`invalidEnablingRefs: []`. Observed tool references included
`manage_livestock`, `get_livestock_movements`, `manage_work_windows`,
`record_farm_plan`, `repair_machine`, `register_species_detail`,
`get_herd_status`, `unlay_machine`, `get_nutrient_status` and
`manage_poultry action=register`.

### P4 — prompt cap keeps the critical row

`selectPromptAlerts(36 alerts)` → `total 36 unique 36 duplicates 0`,
`criticalRank 0`, top 5 ids: `critical:WITHDRAWAL_ACTIVE:H-002`,
`high:biosecurity:standstill:H-002`, `high:reserve:feed:H-001`,
`high:workwindow:smoke`, `medium:farmplan:unfiled`.

### P5 — duplicate-id collapse on a live seed-1 state

Injected two events with the same `id: 'PROBE-DUP'` (severity `low` and
`high`) into the seeded state and called `buildObservation`:

```
dedupeProbe rows: 1 severity: high
allAlertsSortedAfterDedupe: true
```

### P6 — settlement of the critical alert

`manage_livestock action=treat` created `WITHDRAWAL_ACTIVE:H-002` (critical);
`end_phase { wake_in_days: 12, interrupt: 'none' }` advanced day 1 → day 13
(48 ticks, 80.9 s wall) and the re-read observation returned:

```
criticalBefore [ "WITHDRAWAL_ACTIVE:H-002" ]
wake call code OK day 13 phase morning ms 80950
criticalAfter []
withdrawalAfter []
```

A too-short withdrawal is refused:
`manage_livestock ... withdrawalTicks:1` → `WITHDRAWAL_TOO_SHORT`,
`minimumWithdrawalTicks: 48`.

## Tests consulted

- `tests/unit/engine/wave4-observation-fixes.test.ts:127` — duplicate id keeps
  the highest-severity row.
- `tests/unit/engine/wave4-observation-fixes.test.ts:151` — duplicate event ids
  collapse in the published list.
- `tests/unit/engine/wave4-observation-fixes.test.ts:119` — zone `critical`
  briefing preserves `critical`.
- `tests/unit/engine/enh-slice-12.test.ts:267` — `alertPriority` ordering.
- `tests/unit/engine/zone-stress-producer.test.ts:88` — `buildZoneAlerts`
  emits a stress row.

## Limitations

1. **No full 365-day live dispatcher run.** Simulated days cost ≈15 s each
   (day roll) and a 12-day `wake_in_days` skip cost ≈81 s, so a full year
   (~1,460 ticks) is impractical in this environment. Year-scale evidence is
   taken from the committed seed-1 reference artifact
   `docs/reference/scripted-year-baseline.json` (scripted driver):
   `outcome: completed`, `profitCents: -23045970`, `harvestedCropLots: 0`.
   That artifact carries no alert-fan-in telemetry, so alert ordering over an
   entire year is inferred from the deterministic code path, not directly
   observed.
2. **Late activation was mid-run, not calendar-late.** The seed-1 session
   acquired a new herd on day 3 rather than in a late-season month; the code
   path (`state`-gated feed → `zoneBriefingAlerts` → `mergeAlertsById` → sort)
   is identical at any day.
3. **Live model provider not invoked** (per prompt, no provider
   authorization required for this audit).

## Summary

- Anchors checked: 9; missing: 0; zero-live-caller alert helpers: 1
  (`nutritionShareAlerts`).
- Runtime probes executed: 6 (all seed 1); failures: 0.
- lat.md references unresolved: 0.


---

## Post-implementation verification (2026-12-31)

Re-verified after implementing findings F1–F4. Original audit transcript above
is kept intact.

### Code changes

- `src/farmbench/engine/observe-views.ts`: added `MAX_OBSERVED_ALERTS = 100`;
  `buildObservationTail` now `mergeAlertsById` then sorts `allAlerts`.
- `src/farmbench/engine/observe.ts`: `buildObservation` sorts merged alerts by
  `alertPriority` then id before slicing to `MAX_OBSERVED_ALERTS`; added
  `alertCount` and optional `alertsDropped` to `Observation`.
- `src/farmbench/engine/bees.ts`: dead apiary colony (`apiary:dead:<id>`) now
  `critical`; `ApiaryAlert.severity` includes `critical`.
- `lat.md/tools.md#Observations`: documents the alert bound and counts.
- `tests/unit/engine/cross-domain-alert-farmer-fixes.test.ts`: 4 regressions.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/engine/cross-domain-alert-farmer-fixes.test.ts` | pass (4/4) |
| `bun test tests/unit/engine/wave4-observation-fixes.test.ts tests/unit/engine/wave5-alert-fan-in-notice-delta.test.ts` | pass (12/12) |
| `bun test tests/unit/engine/enh-w43-observation-visibility.test.ts tests/unit/engine/p0-observation-pipeline.test.ts` | 13 pass, 1 pre-existing fail (`opportunity relevance rotation`; alert-unrelated) |
| `bun test tests/unit/agent-readiness-v6-body-condition-reserve.test.ts tests/unit/backlog-r5-observe-views.test.ts` | 21 pass, 2 pre-existing fails (`phenology` crop GDD target; alert-unrelated) |
| `bun test tests/unit/agent-readiness-v2-crossfile.test.ts` | 13 pass, 2 pre-existing fails (`WATER_FROZEN`; alert-unrelated) |
| `bunx tsc --noEmit` | pass |
| `bunx biome check --diagnostic-level=error src/farmbench/engine/observe.ts src/farmbench/engine/observe-views.ts src/farmbench/engine/bees.ts tests/unit/engine/cross-domain-alert-farmer-fixes.test.ts` | pass |
| seed-1 `createRun`/`createSession`/`invokeTool('get_observation')` probe | `code OK`, `alertCount: 24`, `alerts.length: 24`, unique ids, top alert `high:nutrition:feed-share:H-001` |
| `bun run lat check` | exit 1 with 279 pre-existing repo-wide errors; no error referencing the changed `lat.md/tools.md` section |

### Regression coverage added

- F1: starving herd emits `nutrition:feed-share:H-001` (high,
  `manage_livestock`) in the published observation.
- F2: 131+ alerts are capped at `MAX_OBSERVED_ALERTS`, `alertCount` and
  `alertsDropped` reconcile, and the critical row stays first.
- F3: `buildObservationTail(...).allAlerts` is de-duplicated and sorted.
- F4: a dead apiary colony raises a `critical` alert ahead of `high` warnings.
