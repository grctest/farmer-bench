# Findings and fixes

Severity-ranked findings for the cross-domain alert farmer audit. Every finding cites a file/symbol pair with its live-caller chain. No tests or simulations were run; the operator brief substitutes static evidence for the optional `--seed 1` probe.

## Summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | — |
| High | 3 | F-01, F-02, F-03 |
| Medium | 6 | F-04, F-05, F-06, F-07, F-08, F-09 |
| Low | 6 | F-10, F-11, F-12, F-13, F-14, F-15 |

No finding blocks the agent from running a season. The High findings distort what the agent perceives or make a critical alert unresolvable.

---

## F-01 (High) Critical zone alerts are sticky and have no resolving action

**Stage:** 6, 7.

**Symptom.** Once a zone's `max(pestLevel, diseaseLevel, sprayDamage) >= 0.7`, `ZONE_STRESS_ALERT` is `critical` for the rest of the run, even on a fallow zone, and every multi-day sleep keeps waking for it. The named enabling tool is a read-only scout.

**Evidence / live-caller chain.**

- `buildZoneAlerts` emits the alert from persisted zone pressure: `src/farmbench/engine/zone-observability.ts:599-621` (severity `stress >= 0.7 ? 'critical' : 'warn'` at 609).
- The only writer of `zone.pestLevel`/`zone.diseaseLevel` in all of `src` is `applySpilloverProducer`: `src/farmbench/engine/crop-zone-commit.ts:1739-1787`, which only raises them via `spreadPestZoneToZone`.
- `zone.sprayDamage` is written upward by spray settlement: `src/farmbench/engine/spatial-nutrients-spray-health.ts:849-871`.
- Harvest preserves the values: `harvestZone` spreads the zone and only clears the stand: `src/farmbench/engine/crop-zones.ts:1429-1480` (fallow branch at 1469-1480).
- Guidance names `scout_field`: `src/farmbench/engine/zone-observability.ts:518-522`; `scout_field` is registered at `src/farmbench/tools/registry/field-work.ts:699` and is a read.
- Wake path: `criticalWakeAlerts` → `shouldWakeEarlyForAlerts` at `src/farmbench/runner/phase-advance.ts:294,336`.

**Fix.** In `src/farmbench/engine/crop-zones.ts` (`harvestZone`, `abandonZone`) reset `pestLevel`, `diseaseLevel` and `sprayDamage` when a zone goes fallow; in the spray branch of `src/farmbench/engine/crop-zone-commit.ts` apply treatment efficacy to zone pest/disease instead of only raising `sprayDamage`; in `buildZoneAlerts` skip zones with no `cropStand` and `standStatus === 'fallow'`. Add a unit test that harvesting or treating a 0.8-pressure zone removes or downgrades the alert.

---

## F-02 (High) `AlertObservation.severity` cannot represent the `critical` value it emits

**Stage:** 4.

**Symptom.** The declared severity union omits `critical`, but zone alerts emit it at runtime through a cast. Typed consumers must cast again or will silently mishandle it.

**Evidence / live-caller chain.**

- `AlertObservation.severity?: EventState['severity']`: `src/farmbench/engine/observe.ts:2012`.
- `EventState.severity: 'low' | 'medium' | 'high'`: `src/farmbench/engine/state/record-state.ts:131`.
- Producer casts: `src/farmbench/engine/realism/zone-observation.ts:50-55`.
- Consumer casts: `src/farmbench/providers/prompt.ts:270-276`; `src/farmbench/runner/dispatcher-transcript.ts:208-214`.
- The web client already ranks `critical`: `src/_astro/src/game/alert-order.ts:11-16`.
- `alertPriority` handles it: `src/farmbench/engine/observe-alerts.ts:4674-4684`.

**Fix.** In `src/farmbench/engine/observe.ts` add `export type AlertSeverity = EventState['severity'] | 'critical';` and use it for `AlertObservation.severity`. Type `ALERT_SEVERITY_PRIORITY` as `Record<AlertSeverity, number>` in `observe-alerts.ts`, delete the casts in `zone-observation.ts`, `prompt.ts` and `dispatcher-transcript.ts`, and add an exhaustive switch guard so a future severity fails compilation.

---

## F-03 (High) Late-domain frost/heat alerts use a constant seed instead of the run seed

**Stage:** 2, 6.

**Symptom.** Environmental readiness alerts derive weather from the literal `'farmbench'` seed while the rest of the observation uses the run seed. Alerts can contradict the run's settled weather and forecasts, and the same alert id is computed from two different seeds.

**Evidence / live-caller chain.**

- `dailyWeatherForDay('farmbench', day)`: `src/farmbench/engine/observe-alerts.ts:1570` (pumpkin frost nights).
- `forecastWeatherWithConfidence('farmbench', …)`: `observe-alerts.ts:1729` (layer heat), `1758` (feedlot heat).
- `environmentalReadinessAlerts(state, todayWeather)` has no seed parameter: `observe-alerts.ts:1168-1174`; called from `src/farmbench/engine/observe-views.ts:5089`, where `options.seed` is available.
- Run-seeded settled weather is computed in `buildObservationContext`: `observe-views.ts:4501-4508`.
- `domainObservationAlerts(state, seed)` does the same forecast correctly with the run seed: `observe-alerts.ts:3003-3006, 3136-3146`.

**Fix.** Add `seed: string = 'farmbench'` to `environmentalReadinessAlerts`, pass `options.seed ?? 'farmbench'` at `observe-views.ts:5089`, and replace the three literals. Add a test asserting the alert's forecast equals `forecastWeatherWithConfidence(seed, …)`.

---

## F-04 (Medium) Alert-shaped records in `Observation.v6` bypass the alert fan-in

**Stage:** 2, 3.

**Symptom.** `rootHolding`, `clampOverrun` and `contractFallback` rows carry `kind: 'alert'`, `severity` and enabling tools, but they are published only inside `Observation.v6`. They are never merged, ranked, deduped, capped or counted as dropped, and their enabling tools are not front-loaded into the text-prompt tool slice.

**Evidence / live-caller chain.**

- Built by `v6ObservationViews`: `src/farmbench/engine/observe.ts:221-719` (`rootHolding` 456-461, `clampOverrun` 503-515, `contractFallback` 519-535).
- Published wholesale at `observe.ts:4599`; only `forecast`, `catalogues` and `wildlife` are mirrored (`observe.ts:4264-4269, 4602-4618`).
- The merged alert list is built separately: `observe.ts:4679-4687`.
- Tool front-loading walks only `observation.alerts`, `deadlines` and `notices`: `src/farmbench/providers/prompt.ts:330-343`.

**Fix.** Either feed these rows into `alertFanIn` in `src/farmbench/engine/observe-views.ts:5036-5090` (then they inherit ranking, dedupe and caps), or change their published shape to a non-alert record type so no consumer mistakes them for ranked alerts. Add them to the dropped-alert accounting if they stay alert-shaped.

---

## F-05 (Medium) `Observation.alerts` has no bounded slice while notices do

**Stage:** 3.

**Symptom.** The merged alert list is unbounded. In a busy late-season run it can exceed the 512 KiB tool-result cap; the truncation preview keeps only `high`/`critical` alerts, so `medium` (`warn`-level zone stress) rows can vanish from what the agent actually receives.

**Evidence / live-caller chain.**

- Notices are capped at `MAX_OBSERVED_NOTICES = 100` with dropped counts: `src/farmbench/engine/observe-views.ts:30, 5200-5234`.
- Alerts are merged and sorted with no cap: `observe-views.ts:5107`; `src/farmbench/engine/observe.ts:4679-4687`; declared unbounded at `observe.ts:3432`.
- Whole-result cap: `MAX_TOOL_RESULT_BYTES` (512 KiB) in `src/farmbench/runner/limits.ts`, applied by `boundToolResultData` (`src/farmbench/runner/dispatcher-transcript.ts:246-269`).
- Critical-only preview filter: `decisionCriticalPreview` at `dispatcher-transcript.ts:199-221` keeps severity `high`/`critical` only.
- Prompt cap 25: `src/farmbench/providers/prompt.ts:221-222, 710-747`.

**Fix.** Add `MAX_OBSERVED_ALERTS` beside `MAX_OBSERVED_NOTICES` in `observe-views.ts`, slice severity-first after the merge, publish `alertsDropped`, and include deadline-bearing `medium` alerts in `decisionCriticalPreview`.

---

## F-06 (Medium) Two feeds share an alert id, so one distinct alert is silently lost

**Stage:** 3, 5.

**Symptom.** For a feedlot herd and the same hot day, `environmentalReadinessAlerts` and `domainObservationAlerts` both emit `herd:heat_window:<herdId>:<day>` with different messages. `mergeAlertsById` keeps the first on a severity tie, dropping the second.

**Evidence / live-caller chain.**

- Producers: `src/farmbench/engine/observe-alerts.ts:1770` and `observe-alerts.ts:3150`.
- Merge semantics (highest severity, first on tie): `observe-alerts.ts:4690-4704`.
- Merge call sites: `observe-views.ts:5107`, `observe.ts:4679`.
- The template is also used for layers at `observe-alerts.ts:1740`.

**Fix.** Namespace ids by owner (`env:herd:heat_window:…`, `domain:herd:heat_window:…`) or extract one `herdHeatWindowAlerts(state, seed)` helper called once. Add a unit test with two rows sharing an id and different messages asserting both survive under distinct ids.

---

## F-07 (Medium) Informational rows re-emit forever instead of being deltas

**Stage:** 2, 5.

**Symptom.** `ZONE_COMPLETE` is emitted for every zone ever completed on every observation, `FLOWER_CUT_STATUS` for every flower zone, and apiary status rows for every colony. The list grows with history, consuming prompt slots and bytes; the "briefing delta" comment is not what the code does.

**Evidence / live-caller chain.**

- `ZONE_COMPLETE` for every `zoneProgress >= 100` on every order regardless of status: `src/farmbench/engine/zone-observability.ts:561-589`; `zoneProgress` persists on the order (`src/farmbench/engine/scheduler/work-orders.ts:1190-1209`).
- `FLOWER_CUT_STATUS`: `zone-observability.ts:623-659`.
- Apiary rows: `src/farmbench/engine/observe-alerts.ts:2735-2785`.
- Doc comment "Briefing deltas": `zone-observability.ts:558`.

**Fix.** Persist a last-seen stamp per alert id (or per order/zone) and emit only on transition; exclude `complete`/`cancelled` orders from `buildZoneAlerts`; or move status rows to a separate status view.

---

## F-08 (Medium) `delayed` observability does not withhold current-day alerts

**Stage:** 3.

**Symptom.** The delayed fidelity is documented to keep only expired alerts, but the filter keeps every alert without `expiresAtTick` (nearly all of them), so current-day alerts leak through.

**Evidence / live-caller chain.**

- Filter: `src/farmbench/runner/observability.ts:226-230`.
- Doc: `lat.md/providers.md#Fidelity and perturbation` (line 63), "delayed strips current-day notices, postings and events and keeps only expired alerts".
- Applied to `get_observation` through `observationWithSessionContext`: `src/farmbench/runner/dispatcher-transcript.ts:91-94`.

**Fix.** Stamp `yearIndex`/`day` on alerts (or reuse the event start day) and filter by date in delayed mode; if the current behavior is intended, update the doc and the observability notes.

---

## F-09 (Medium) No committed fixed-seed artifact pins alert ordering or uniqueness

**Stage:** 8.

**Symptom.** There is no reproducible evidence that the merged alert list stays ordered, deduped and complete over a 365-day run. Unit tests pin pieces; the reference year pins none.

**Evidence / live-caller chain.**

- `docs/reference/scripted-year-baseline.json` contains zero `"alerts"` entries; `scripts/check-reference-year.ts` checks hashes, NAV, profit and lots, not alerts.
- Golden canary pins state hashes only: `tests/golden/canary-hashes.ts`.
- Piece tests: `tests/unit/engine/wave4-observation-fixes.test.ts:96-175`, `tests/unit/engine/enh-slice-12.test.ts:261-275`, `tests/unit/engine/enh-slice-28.test.ts:89-111`.
- The observation is not persisted: phase commits store `phase_resolution` (`src/farmbench/runner/phase-advance.ts:162-174`), not the observation; transcript rows store calls only (`src/farmbench/runner/dispatcher-transcript.ts:100-115`).

**Fix.** Add a bounded alert digest per phase to the reference-year artifact (ordered `{id, severity}` plus `alertsDropped`/`criticalAlertsDropped` from the prompt window) and verify it in `scripts/check-reference-year.ts`; or add a golden observation canary at fixed ticks with a committed id/severity list.

---

## F-10 (Low) `mode: 'delta'` and `includeProvenanceGapReport` are accepted but not advertised

**Stage:** 1.

**Evidence / live-caller chain.** The dispatcher reads `mode` (`src/farmbench/runner/dispatcher-transcript.ts:48-55`), the handler reads `includeProvenanceGapReport` (`src/farmbench/tools/registry/observe.ts:323-329`), but the provider schema is narrowed by `readToolArgKeys` (`src/farmbench/tools/registry.ts:345-389`) against `READ_ARG_ALLOWLIST` (`303-328`), which contains neither key. `mode` is tolerated at dispatch via `VALIDATION_ARG_KEYS` (`registry.ts:637-653`); `includeProvenanceGapReport` is tolerated only because the generated validation schema is open.

**Fix.** Add a hand-written `inputSchema` to the `get_observation` entry declaring `mode` (`full|delta`) and `includeProvenanceGapReport`, or extend the allowlist and description.

---

## F-11 (Low) `get_observation` relies on its name prefix for read-only status

**Stage:** 1.

**Evidence / live-caller chain.** No `readOnly: true` on the entry (`src/farmbench/tools/registry/observe.ts:315-361`); `isReadOnlyTool` falls back to the `get_` prefix (`src/farmbench/tools/registry-types.ts:131-134`); reflection admission (`src/farmbench/runner/dispatcher.ts:544-562`) and session projection (`src/farmbench/runner/dispatcher-transcript.ts:63-70`) depend on it.

**Fix.** Set `readOnly: true` explicitly.

---

## F-12 (Low) Unknown severities rank below `low` with no compile error

**Stage:** 4.

**Evidence / live-caller chain.** `ALERT_SEVERITY_PRIORITY` is `Record<string, number>` with fallback 4: `src/farmbench/engine/observe-alerts.ts:4674-4684`.

**Fix.** Key the table by the closed `AlertSeverity` union and make the fallback unreachable or fail loudly.

---

## F-13 (Low) `isCriticalAlert` treats `high` and `critical` alike

**Stage:** 4.

**Evidence / live-caller chain.** Predicate at `src/farmbench/providers/prompt.ts:270-276`; used for the 8-slot floor at `441-457` and for the dropped counters at `728` and `908-916`.

**Fix.** Reserve the floor for `critical` first, fill with `high`, and report separate counts.

---

## F-14 (Low) `WITHDRAWAL_ACTIVE` names a read-only enabling tool

**Stage:** 7.

**Evidence / live-caller chain.** Guidance at `src/farmbench/engine/zone-observability.ts:527-530` names `get_herd_status`; the tool is a read (`src/farmbench/tools/registry/foundation.ts:137`); the actual remedies are waiting or selling clean head (`sell_product`, `manage_livestock`), and the block is clock-derived (`src/farmbench/engine/livestock-health.ts`).

**Fix.** Add a resolving-tool list to the guidance (or rename the field to `explainingTool`) and surface the sale-gate code.

---

## F-15 (Low) `v6` publishes `catalogues` and `wildlife` twice

**Stage:** 2.

**Evidence / live-caller chain.** `v6` is spread at `src/farmbench/engine/observe.ts:4599`, then `catalogues` and `wildlife` are re-published at top level from the same object at `4600-4618`; the prompt serializes the whole observation body (`src/farmbench/providers/prompt.ts:670`).

**Fix.** Keep one location (prefer top-level, and drop the two members from `v6`), or document why both are needed.

---

## Suspicions checked and refuted

| Prompt suspicion | Verdict | Evidence |
|---|---|---|
| `buildObservation` never de-duplicates the merged list | **Refuted** | `mergeAlertsById` at `src/farmbench/engine/observe-views.ts:5107` and `src/farmbench/engine/observe.ts:4679`; test `tests/unit/engine/wave4-observation-fixes.test.ts:127-149` |
| `zoneBriefingAlerts` downgrades zone `critical` to `high` | **Refuted** | `src/farmbench/engine/realism/zone-observation.ts:50-55` preserves `critical`; test `wave4-observation-fixes.test.ts:96-123` |
| A critical alert ties with routine high alerts in the sort | **Refuted** | `alertPriority` critical 0 vs high 1 (`src/farmbench/engine/observe-alerts.ts:4674-4684`); only the prompt floor collapses the tiers (F-13) |
| The merged list carries no cap | **Confirmed** | F-05 |
| `AlertObservation.severity` is typed without `critical` | **Confirmed** | F-02 |
| Duplicates crowd out distinct alerts | **Confirmed in a different form** | F-06 (shared id) and F-07 (permanent repeats), not surviving duplicate ids |
