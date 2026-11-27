# Findings and fixes — phase-wake farmer (multi-day sleep / quiet-day hints)

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). `src/farmbench/engine/observe.ts` was concurrently edited during the audit; its line numbers drifted, so symbol anchors (not line numbers) are authoritative there.

---

## F1 — High: `quietDayHint` claims a quiet day while a high-severity non-zone alert is present

**File/symbol:** `src/farmbench/engine/realism/zone-observation.ts#quietDayHint:90-116` — returns `null` only for unfinished work orders, obligations/scheduled items due ≤3 days, and `buildZoneAlerts` warn/critical alerts. It never inspects the alert array published by `src/farmbench/engine/observe.ts#buildObservation`, which assembles `allAlerts` (events, work orders, wildlife, security, incidents, health, work windows, 30+ producers) plus `cashFlowAlerts` (`cash_flow:payable_wall`, severity `high`).

**Live-caller chain:** `tools/registry/clock.ts#clockToolEntries:99-104` publishes `quiet_day_hint` in a morning `end_phase` result; `runner/dispatcher.ts:1414` publishes `sleep.quietDay` from the same helper. The helper is therefore the agent's authoritative "is today quiet?" signal.

**`--seed 1` probe:** on the opening state with `finance.cashCents = -1`, `buildObservation(state).alerts` contained `{"id":"cash_flow:payable_wall","kind":"finance","severity":"high","message":"Projected cash shortfall: 54001 cents of payables due within 14 days exceed cash on hand; call project_cash_flow to plan cover"}`, while `quietDayHint(state)` returned `"Quiet day: no scheduled events, running work orders or near-term deadlines."` Zone-only checks behaved correctly (warn zone → `null`), confirming the gap is specifically non-zone alerts.

**Impact:** exactly the suspected advisory seam — an agent trusting `quiet_day_hint` may start a 30-day sleep through a cash shortfall, an active warn/high event, or any enterprise alert. The hint contradicts the observation the same tool surface shows.

**Fix:** change to `quietDayHint(state, alerts?: readonly AlertObservation[])`, return `null` when any supplied alert has `severity` of `medium`/`high` (or `warn`/`critical`), and pass `buildObservation(state).alerts` at both `clock.ts:101` and `dispatcher.ts:1414` (or compute the hint inside `buildObservation` where the assembled array exists). Import the shared terminal-work-order status set instead of duplicating it, and add a regression asserting `null` for a state whose only issue is `cash_flow:payable_wall`.

---

## F2 — High: a critical `ZONE_STRESS_ALERT` cannot be resolved, so `critical` sleeps get stuck at zero days forever

**File/symbol:** `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:420-479` emits `ZONE_STRESS_ALERT` from `field.zones[].pestLevel/diseaseLevel/sprayDamage` (critical at ≥0.7) with a `causeChain` naming no enabling tool. The only engine writer of those fields is `src/farmbench/engine/crop-zone-commit.ts#applySpilloverProducer:628-670`, which spreads pressure between zones and cannot lower a treated zone; `src/farmbench/engine/crop-zones.ts#advanceZoneTick:527-567` leaves them untouched. No tool in `src/farmbench/tools/` writes `zone.pestLevel`/`diseaseLevel` downward (`get_zone_alerts`, `get_zone_detail`, `get_management_zones`, `scout_field` are reads; `spray_field` creates a work order).

**Live-caller chain:** `buildZoneAlerts` → `criticalWakeAlerts:58-65` → `phase-controller#criticalAlertIds:73-75` → `phase-advance#advanceSleepDays:281-293` (immediate wake) and `:319-335` (mid-sleep wake) ← `dispatcher.ts:1395`. Because the underlying truth never changes, every re-entry takes the immediate-wake branch again.

**`--seed 1` probe:** realism seed 1 with `zone.pestLevel = 0.9` → first `end_phase {wake_in_days:5, interrupt:'critical'}` returned `simulatedDays: 0`, `wakeReason: {"reason":"critical_alert","alertIds":["ZONE_STRESS_ALERT:F-001:Z-01"]}` and clock stayed y0 d1. `get_zone_alerts` surfaced the alert without an enabling tool; `spray_field` attempts returned `UNKNOWN_ID`/`VALIDATION_ERROR`, created `WORKORDERS []`, and `ALERTS_AFTER_SPRAY` was unchanged. `repeat.ts` then issued three consecutive critical sleeps: all three returned `simulatedDays: 0` with the same id and `ticks: 0`.

**Impact:** a genuine critical wake that the agent cannot settle converts multi-day sleep into a permanent no-op. The agent can only escape by switching to `interrupt:'none'`, defeating the guarantee being audited.

**Fix:** add a zone-resolution tool (`treat_zone`/`scout_zone`, or extend `spray_field` zone settlement) that reduces `zone.pestLevel`/`diseaseLevel` through existing pest-treatment economics and posts cost to the ledger; name that tool in the alert `causeChain` as work-order alerts name `activate_work_order`. Add nightly decay in `advanceZoneTick` so alerts can clear with time, and suppress re-wake on an identical alert id until its truth changes. Regression: wake → resolve → assert `criticalWakeAlerts(state) === []` and a subsequent critical sleep advances 5 days.

---

## F3 — High: the default `standard` seed-1 year produces zero early-wake evidence; the guarantee is vacuous there

**File/symbol:** `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:420-548` derives all wake-worthy alerts exclusively from realism seams (`field.zones`, `herd.cohorts`, `herd.individuals`, `herd.treatments`). `src/farmbench/engine/run-config.ts#STANDARD_SPATIAL` and `createStandardSystems` keep those seams absent in `standard` runs, so `criticalWakeAlerts` is permanently empty on the default ruleset.

**Live-caller chain:** `criticalAlertIds:73-75` ← `advanceSleepDays:282,324` ← `dispatcher.ts:1395` — the chain is live but its input is always `[]` in `standard`.

**`--seed 1` probe:** `explore.ts` on `createRun({seed:'1'})` → `ZONE_ALERTS_STD []`, `WAKE_ALERTS_STD []`, `QUIET_STD` non-null; both `interrupt` modes completed 3 days with `wakeReason: completed`. `season.ts` (73 × `end_phase wake_in_days:5 interrupt:critical`) → `ticks: 1460`, `maxZoneAlerts: 0`, `reasons: {"completed":73}`, `earlyWakes: 0`. Realism seed 1 also opened with `REAL_ZONE_ALERTS []` (zones exist but stress values are 0; cohorts empty). `bun run farmbench run --seed 1` uses the no-op driver and does not request sleeps at all.

**Impact:** no transcript, manifest, or CLI artifact on the audited default path can show the wake mechanic working. The documented guarantee ("multi-day sleep wakes only for configured critical alerts") is untestable and effectively cosmetic unless the operator opts into a ruleset/data state the README does not present as required.

**Fix:** either derive a wake-worthy signal from always-present state (e.g. a `high` entry in `buildObservation.alerts`) so the default path can wake, or explicitly document/gate the guarantee to `realism_v1` and expose a `get_wake_config` tool listing the three alert types and thresholds. Add a seed-1 fixture that naturally raises a critical alert and assert ≥1 `wakeReason: critical_alert` in a 365-day regression.

---

## F4 — Medium: the sleep result reports the pre-sleep clock and quiet hint

**File/symbol:** `src/farmbench/runner/dispatcher.ts:1403-1419` builds the sleep payload from `asRecord(result.data)` (the `end_phase` preview, which returns the unchanged state) and computes `quietDay: quietDayHint(nextState) !== null` at line 1414. `nextState` is the state **before** `advanceSleepDays` mutates `nextRun`. `src/farmbench/tools/registry/clock.ts#clockToolEntries:82-104` likewise derives `phase`/`day`/`quiet_day_hint` from the pre-advance state.

**Live-caller chain:** `invokeToolCore` → `advanceSleepDays` (dispatcher.ts:1395) — the executed outcome is assigned to `nextRun`/`session.run` but not used to rebuild the response fields.

**`--seed 1` probe:** morning y0 d1, `end_phase {wake_in_days:3, interrupt:'critical'}` returned `data.phase: "morning"`, `data.day: 1`, `quiet_day_hint: "Quiet day: …"` alongside `sleep.simulatedDays: 3`; the session clock after the call was y0 d4. In the critical-alert case the payload said `day: 1` with `simulatedDays: 0` and `quietDay: false` even though the agent never moved.

**Impact:** the wake evidence is internally inconsistent — an agent reading `day` gets the morning it left, not the one it woke into, and the quiet hint describes a day that was skipped.

**Fix:** after `advanceSleepDays`, rebuild `data.phase`/`data.day` from `outcome.run.state.clock` and set `quietDay = quietDayHint(outcome.run.state) !== null`; keep the original fields under an explicitly named `preview` sub-object if the old shape is relied upon.

---

## F5 — Medium: the critical-wake predicate is duplicated between preview and execution

**File/symbol:** `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts:58-65` and `#shouldWakeEarlyForAlerts:72-83` carry the same three-clause predicate; `src/farmbench/tools/registry/clock.ts#clockToolEntries:71-78` implements the preview using `shouldWakeEarlyForAlerts` on a separately built alert list, while `src/farmbench/runner/phase-advance.ts#advanceSleepDays:282,324` calls the helper itself. A threshold change in `buildZoneAlerts` is shared, but a change to the "which types wake" rule must be made in both helpers.

**Live-caller chain:** preview path `clock.ts:71-78` (advisory) and execution path `dispatcher.ts:1395` → `phase-advance.ts:282,324` (authoritative). Both are live.

**`--seed 1` probe:** with the injected critical zone, the preview and execution agreed (`wouldWakeNow: true`, `wakeReason: critical_alert`); with `interrupt:'none'` they agreed on `false` while `wakeTriggers` still listed the critical alert. Agreement today does not protect against future drift.

**Impact:** `wouldWakeNow` can silently stop predicting the executed wake, which is exactly the field providers are told to key off (dispatcher.ts:1407-1408 comment).

**Fix:** export one `isCriticalWakeAlert(alert)` from `zone-observation.ts` and use it in `criticalWakeAlerts`, `shouldWakeEarlyForAlerts`, and the clock preview; add a test asserting preview and executed wake agree for all four combinations of alert severity × interrupt mode.

---

## F6 — Low: no feed-forward of pending critical wake or sleep availability in the observation

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation` publishes alerts, deadlines, work orders, and opportunities, but no `criticalWakePending`, `lastWake`, or sleep hint. `src/farmbench/tools/registry/clock.ts#clockToolEntries` is the only place exposing sleep args, via its description and schema.

**Live-caller chain:** `buildObservation` → provider prompt (`lat.md/tools.md#Observations`) and `get_observation`; no field reaches the agent before it decides to call `end_phase`.

**`--seed 1` probe:** baseline observation had `OBS_ALERTS_STD_COUNT 0` and no wake-related field; the critical-zone observation surfaced the `ZONE_STRESS_ALERT` as a generic `event` alert with no "sleep will wake on this" or enabling tool.

**Fix:** add `criticalWakeAlertIds` and a bounded `lastWake` summary to `buildObservation`, and a one-line prompt hint naming `end_phase {wake_in_days, interrupt}` so a text-only agent discovers and audits the control.

---

## F7 — Low: no tractable 365-day wake-evidence artifact for realism runs

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` runs per-tick grid truth in `realism_v1`; the persona sleep loop therefore advances 20 ticks per 5-day sleep with full grid work.

**Live-caller chain:** `createRun({rulesetId:'realism_v1'})` → `createSession` → repeated `end_phase wake_in_days:5` → `advanceInteractivePhase` → `endPhase` → `runTick` (grid system enabled).

**`--seed 1` probe:** `season.ts` for `realism_v1` did not complete within 300 s; no output was produced and none was fabricated. The `standard` variant completed in ~3.4 s but had zero wake-worthy alerts (F3).

**Fix:** provide a fixture/config that disables grid allocation but keeps zone/pen alert seams (or a `prepare_wake_probe` harness tool) so a 365-day wake-evidence regression can run in seconds.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | `quietDayHint` publishes "Quiet day" while `buildObservation` carries a `high` cash-flow alert |
| F2 | High | Critical `ZONE_STRESS_ALERT` has no resolver; three critical sleeps all wake at 0 days (permanent lock) |
| F3 | High | Default `standard` seed-1 year yields 0 early wakes across 73 sleeps — guarantee is vacuous |
| F4 | Medium | Sleep payload reports pre-sleep `phase`/`day`/`quiet_day_hint` |
| F5 | Medium | Critical-wake predicate duplicated between preview and execution — drift risk |
| F6 | Low | Observation has no pending-critical-wake or sleep hint |
| F7 | Low | Realism 365-day wake-evidence probe is intractable (>300 s) with grid truth enabled |
