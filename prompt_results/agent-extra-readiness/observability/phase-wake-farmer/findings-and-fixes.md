# Findings and fixes - phase wake and quiet hint

**Overall verdict: NOT READY for the narrow lens.** The sleep tool is registered, routed and live; the wake decision is genuinely consulted by the dispatcher. But the critical zone-stress wake is unreachable, the withdrawal wake is wrong in both directions, the quiet hint is stale and under-informed, and none of it is durably evidenced.

**Counts:** Critical 0, High 4, Medium 4, Low 8 (16 findings).
**Evidence:** source-verified in this checkout; runtime-probed: none (operator constraint: no tests or season runs).

Severity rubric used here: **High** = the promise of the lens is wrong or the mechanic becomes unusable; **Medium** = the agent gets a misleading signal or cannot resolve/audit a wake; **Low** = edge case, terminology or defense-in-depth.

---

## High

### F01 - Critical `ZONE_STRESS_ALERT` can never be reached, so the critical zone wake is dead

- **Evidence:** `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` marks `ZONE_STRESS_ALERT` critical at stress `>= 0.7` (line 609), where stress is `max(zone.pestLevel, zone.diseaseLevel, zone.sprayDamage)` (600-604).
- `zone.sprayDamage` is capped at `SPRAY_DAMAGE_CAP = 0.5` (`src/farmbench/engine/spatial-nutrients-spray-health.ts` line 97; `sprayDamageForDeposit` 671-695; `applySprayToZones` 811-885).
- `zone.pestLevel`/`zone.diseaseLevel` have one writer in the tree, `src/farmbench/engine/crop-zone-commit.ts#applySpilloverProducer` (1744-1786), which only spreads existing pressure; `src/farmbench/engine/spatial/grid-tick.ts` only reads them (968-969). No path ever seeds them.
- **Live caller chain:** `end_phase{wake_in_days>1}` -> `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1651-1655) -> `src/farmbench/runner/phase-advance.ts#advanceSleepDays` (336) -> `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts` (102-104) -> `buildZoneAlerts`.
- **Impact:** the documented "critical ZONE_STRESS_ALERT" wake in `lat.md/runner-internals.md` and `lat.md/engine-support.md` is unreachable in live play. The surviving warn-level stress is permanent: zone `sprayDamage` has no decay path (the nightly decay in `agronomy.ts` 1588-1595 is field-level), and no tool reduces it.
- **Fix:** feed real pest/disease pressure into zones (or lower the critical threshold to a reachable value), add nightly zone spray-damage decay and a clearing path, and add a seeded probe that reaches `critical`.

### F02 - `WITHDRAWAL_ACTIVE` ignores the clock and never clears after a treatment

- **Evidence:** `buildZoneAlerts` treats `animal.withdrawalUntilDay !== undefined` (and `healthStatus` `treated`/`infected`) as active withdrawal (`zone-observability.ts` 684-709), with no tick comparison. The authoritative sale gate does compare ticks: `src/farmbench/engine/livestock-cohorts.ts#checkAnimalSaleAllowed` (759-770) and `#saleGateForHerd` (1730, 1850-1947).
- `withdrawalUntilDay`/`withdrawalUntilYearIndex` are written on treatment (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts` 1132-1152; `src/farmbench/engine/livestock-nutrition.ts` 872-881) and never cleared anywhere in `src/`.
- **Live caller chain:** sleep -> `advanceSleepDays` (294, 336) -> `criticalWakeAlerts` -> `buildZoneAlerts` -> `WITHDRAWAL_ACTIVE`.
- **Impact:** after one scoped treatment, every multi-day `critical` sleep wakes immediately or at the first morning for as long as the animal remains (the rest of the season in practice), and `quietDayHint` stays null. An `infected` but untreated animal is also mislabelled a withdrawal, with wrong guidance.
- **Fix:** derive the alert from the sale gate's tick-aware record, ignore expired entries, and separate infection from withdrawal.

### F03 - Group/cohort treatments are invisible to the wake alert

- **Evidence:** `treatLivestock` stamps per-animal withdrawal only when `animalIds` are supplied (`registry-livestock-husbandry.ts` 1139-1152); `parseAnimalScope` returns `animalIds` only for that explicit form (`livestock-cohorts.ts` 832-955). Default/cohort calls record a herd treatment (`src/farmbench/engine/livestock-health.ts#recordTreatment` 145-173). `saleGateForHerd` blocks sales from group records (1850-1947), but `buildZoneAlerts` skips its legacy treatment branch when `individuals.length > 0` (`zone-observability.ts` 696-726).
- **Impact:** an agent can be under an active withdrawal, unable to sell, and still sleep through it. The wake surface and the sale gate disagree.
- **Fix:** include group treatment records (tick-checked) in the wake alert, independent of whether the per-head table exists.

### F04 - Sleep envelope's quiet fields are computed from the pre-sleep state

- **Evidence:** `nextState` is `result.state` (`dispatcher.ts` 1608), and the `end_phase` handler returns the input state unchanged (`clock.ts` 79-81). The sleep branch computes `quietDay: quietDayHint(nextState) !== null` and merges the tool's pre-sleep `quiet_day_hint` into the post-sleep record (`dispatcher.ts` 1665-1679).
- **Impact:** a sleep that wakes on a new critical alert can report `wakeReason: critical_alert` and `quietDay: true` in the same envelope; after a long sleep the field describes the departure day. This is the audit's suspected advisory seam.
- **Fix:** compute from `outcome.run.state`, or remove/label the preview.

---

## Medium

### F05 - `quietDayHint` ignores non-zone alerts and named deadlines

- **Evidence:** `src/farmbench/engine/realism/zone-observation.ts#quietDayHint` (124-149) checks only work orders, obligations, scheduled items and `buildZoneAlerts`. The observation's alert fan-in (`src/farmbench/engine/observe-views.ts#buildObservationTail` 5036-5090) includes `incidentAlerts` high with deadlines (`emergency-response.ts` 737-763), `herdHealthAlerts` (`herd-health-programme.ts` 467-483), `cashFlowAlerts` high (`observe-views.ts` 5311-5321) and more. The observation's `deadlines` (5109-5148) include `namedDeadlines` (`observe-alerts.ts` 590) and payables outside `state.obligations`/`state.scheduled` (`upcomingObligationItems`, obligations-night.ts 126-209).
- **Live callers:** `clock.ts` 99-104; `dispatcher.ts` 1675.
- **Impact:** the hint can say "Quiet day" while a high-severity incident is due tomorrow.
- **Fix:** derive quietness from the full observation, or rename it to `zoneQuietDayHint`.

### F06 - The morning hint is delivered at the end of morning

- **Evidence:** `quiet_day_hint` is computed inside the `end_phase` handler while the clock is still in the phase being closed (`clock.ts` 99-104); the advance happens afterwards (`dispatcher.ts` 1682-1690). Entering morning from night produces no hint.
- **Impact:** the hint cannot guide the morning it describes; it is retrospective.
- **Fix:** attach it to the envelope that enters morning, or to the morning observation.

### F07 - Pen-health path is cohort-only and treatment can create the alert

- **Evidence:** `buildZoneAlerts` reads `herd.cohorts` only (`zone-observability.ts` 660-683). `cohortHealth` computes `healthPct = (healthy + recovered) / animals` (`livestock-cohorts.ts` 434-494), so `treated` counts as unhealthy. Cohort-scoped treatment does not update individual `healthStatus` (`registry-livestock-husbandry.ts` 1139-1152).
- **Impact:** a herd without materialized cohorts never alerts; treating a large share of a cohort can drop it below 40% and create a critical alert; the alert may not clear after treatment.
- **Fix:** include individual health, exclude `treated`/recovering from the denominator or weight it separately, and update per-head health on cohort treat.

### F08 - Wake evidence is not durably recorded

- **Evidence:** `wakeReason`/`simulatedDays` live in the tool envelope (`dispatcher.ts` 1665-1679). Transcript entries carry only tick/round/toolCalls/errorCode (`observe.ts` 2111-2116; `dispatcher-transcript.ts` 101-115). The manifest persists `simulatedDays` but no wake cause (`attempt.ts` 624-664; `manifests.ts` 30-73).
- **Impact:** a season artifact cannot distinguish a completed 10-day sleep from a wake on day 2; wake correctness is not auditable or scorable.
- **Fix:** persist a bounded sleep record (requested, simulated, wake reason + alert ids/types, reflections skipped, clamp) in the day log or manifest.

---

## Low

### F09 - Wake set excludes non-zone high/critical alerts, and "wake-worthy" has competing definitions

- **Evidence:** `isWakeWorthy` admits only critical zone/pen or withdrawal (`zone-observation.ts` 89-95). `src/farmbench/providers/prompt.ts#isCriticalAlert` (270-276) and `dispatcher-transcript.ts#decisionCriticalPreview` (181-221) call high/critical "wake-worthy" for prompt/result retention. `lat.md/runner-scripts.md` documents the narrow wake scope as intentional.
- **Impact:** an incident or cash-flow critical can burn cash during a multi-day sleep with no wake, while the agent's context calls it critical.
- **Fix:** widen the wake set or rename the mode/terminology to `zone_critical`.

### F10 - Horizon clamp cannot express "no days remain"

- **Evidence:** `clampSleepToHorizon` returns `Math.max(1, remaining)` (`dispatcher.ts` 859-871), while the horizon guard exempts calls carrying `wake_in_days` (1400-1425). At `remaining <= 0` a one-day sleep still advances.
- **Impact:** a session already at the horizon can cross one more day. Normal attempts stop at the horizon (`attempt.ts` 566-571), so this is defensive.
- **Fix:** return `null`/reject when `remaining <= 0`.

### F11 - `wake_in_days: 1` is previewed as a sleep but is a single-phase advance

- **Evidence:** handler range 1-30 (`clock.ts` 38-50) vs parser range `(1, 30]` (`phase-controller.ts` 44-52); preview at `clock.ts` 71-98.
- **Impact:** the response contains a `sleep` record that did not sleep.
- **Fix:** reject 1 or implement it as a one-day sleep.

### F12 - `reflect: true` plus `wake_in_days` silently prefers sleep

- **Evidence:** the reflection request is recorded (`dispatcher.ts` 1589-1597), then the sleep branch runs (1651-1680) and `advanceInteractivePhase` clears the flags (`phase-advance.ts` 256-266).
- **Impact:** the agent's requested reflection window is discarded without an error.
- **Fix:** reject the combination.

### F13 - `wakeReason` carries ids only

- **Evidence:** `criticalAlertIds` returns strings (`phase-controller.ts` 61-63), attached at `phase-advance.ts` 300-303 and 342-345.
- **Impact:** no type, message, enabling tool or deadline in the wake record; an extra read round is needed to act.
- **Fix:** carry structured alert records.

### F14 - Zone stress/pen alerts lack structured zone/field ids

- **Evidence:** `zoneBriefingAlerts` copies `zoneId`/`fieldId` only when the `ZoneAlert` sets them (`zone-observation.ts` 45-68); `ZONE_STRESS_ALERT` and `PEN_HEALTH_ALERT` set neither (`zone-observability.ts` 606-620, 668-682).
- **Impact:** the agent must parse the message/id to target `scout_field`.
- **Fix:** set the ids on the alert.

### F15 - `end_phase` envelope does not report the resulting clock

- **Evidence:** the handler data carries the pre-advance phase/day (`clock.ts` 79-84); the sleep record carries `simulatedDays` but not the resulting day/phase (`dispatcher.ts` 1665-1679).
- **Impact:** after any end_phase (especially a multi-day sleep) the agent needs another read to know where it is.
- **Fix:** add the post-advance clock to the envelope.

### F16 - "2-round quiet-day floor preserved" is advertised but absent

- **Evidence:** the `end_phase` description (`clock.ts` line 20) promises it; no quiet-day round logic exists in `src/` (only `quietDayHint`), and `PHASE_WINDOWS` is a flat 10 rounds per interactive phase (`engine/clock.ts` 20-49).
- **Impact:** the agent may plan around a budget behavior that does not exist.
- **Fix:** implement it or remove the claim.

---

## Verified working (not findings)

- `end_phase` is registered in the clock group and spread into `TOOL_REGISTRY` (`clock.ts` 11-136; `registry.ts` 198), available in every phase (`isToolAvailableInPhase`, `registry-types.ts` 152-163).
- `wake_in_days`/`wakeInDays`/`interrupt`/`reflect` are in the generated provider surface (`input-schema-fallbacks.json`, `end_phase`) and in the dispatcher validation vocabulary.
- `advanceSleepDays` is the live sleep path, not a published-only helper (`dispatcher.ts` 1651-1680; `phase-advance.ts` 287-372).
- `interrupt: 'none'` never wakes and single-phase sleeps never consult wake alerts (`phase-advance.ts` 293, 335; `phase-controller.ts` 44-52).
- Immediate wake leaves the run unchanged with `simulatedDays: 0` (`phase-advance.ts` 292-305).
- Reflection windows are suppressed and counted during sleep rather than waking the agent (`phase-advance.ts` 349-356).
- Bankruptcy is checked each iteration and reported as `wakeReason: bankrupt` (`phase-advance.ts` 310-319).
- Both wake checks and the clock preview share `criticalWakeAlerts` + `shouldWakeEarlyForAlerts`, so preview and execution cannot disagree at the start of a sleep (`clock.ts` 71-78; `phase-advance.ts` 294, 336).
