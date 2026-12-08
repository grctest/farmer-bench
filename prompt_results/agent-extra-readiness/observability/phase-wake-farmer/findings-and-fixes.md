# Findings and fixes — phase-wake farmer

Severity-ranked. Evidence class `source-verified` = proved by reading `file:line`; runtime not re-probed.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 3 (2 original + NEW-01) |

## F07-1 (Medium, source-verified) — `quietDayHint` ignores non-zone warn-or-worse alerts

- **File/symbol:** `src/farmbench/engine/realism/zone-observation.ts#quietDayHint` (lines 94-124).
- **Why:** the "quiet" test is: no unfinished work orders, no obligation/scheduled deadline within 3 days, and no warn-or-worse alert **from `buildZoneAlerts` only** (line 119). Non-zone warn/high alerts are not consulted: e.g. the high-severity `cash_flow:payable_wall` alert (observe-views.ts:3619-3628), herd-health alerts (`herd-health-programme.ts`), wildlife, security and emergency alerts. If none of those coincides with a ≤3-day deadline, `quietDayHint` returns "Quiet day" while a high-severity alert is present. Stage 6 requires null whenever a warn-or-worse alert exists.
- **Re-verified:** `quietDayHint` is still `zone-observation.ts:94-124` and line 119 still checks `buildZoneAlerts(state)` only; the cash-flow high alert is still built outside that set (`observe-views.ts:3619-3628`). (source-verified)
- **Exact fix:** compute the noisy check over the same merged alert set the observation publishes (or at least over all `*Alerts` feeds), not just `buildZoneAlerts`; e.g. pass the observation's alert list into `quietDayHint`.
- **Improved fix:** the merged set already exists as `allAlerts` inside `buildObservationTail` (`observe-views.ts:3392-3457`, returned at `4102`), but `quietDayHint` is called with state only from the clock tool (`tools/registry/clock.ts:101`) and the dispatcher (`dispatcher.ts:1569`). Extract a state-only `allObservationAlerts(state, options)` helper from `buildObservationTail` into a neutral module (or pass the alert list through both callers) rather than importing `observe-views` into `engine/realism` (which would create a cycle: `observe-views` already imports the realism zone slice). This fix collides with F07-2's: both need the same merged alert source, so land one helper for both.
- **Regression addition:** a medium-severity herd-health alert with no near deadline must also suppress the hint, not only `cash_flow:payable_wall`.
- **Positive regression scenario:** a `cash_flow:payable_wall` high alert with no near deadline → `quietDayHint` returns null.
- **Negative regression scenario:** truly quiet state (no alerts, no deadlines) → hint still returned.

## F07-2 (Medium, source-verified) — the `critical` interrupt only honours zone/pen/withdrawal alerts

- **File/symbol:** `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts` / `#shouldWakeEarlyForAlerts` (lines 62-87).
- **Why:** both filter to critical `ZONE_STRESS_ALERT`, critical `PEN_HEALTH_ALERT`, or any `WITHDRAWAL_ACTIVE`. A high-severity alert in any other domain (cash shortfall, fire/security, disease outbreak, power outage, barn heat) never shortens a multi-day sleep. The behaviour is documented (engine-support.md:73), but an agent requesting `interrupt:'critical'` reasonably expects all critical events to wake it; this is a functional gap for agentic readiness.
- **Re-verified:** `criticalWakeAlerts` and `shouldWakeEarlyForAlerts` still carry the identical three-way predicate (`zone-observation.ts:62-69,81-86`), and `ZoneAlert.severity` is still `'info' | 'warn' | 'critical'` (`zone-observability.ts:473-481`). (source-verified)
- **Exact fix:** broaden the wake predicate to the same critical tier the prompt uses (`isCriticalAlert`), optionally with a per-domain allowlist so `none` still never wakes.
- **Improved fix:** the named `isCriticalAlert` is not exported and is provider-layer (`providers/prompt.ts:264-269`), and it compares `AlertObservation` severities (`high`/`critical`) while the wake path consumes `ZoneAlert` (`info`/`warn`/`critical`) - importing it would invert the engine -> provider layering and mix two severity vocabularies. Instead add an engine-level severity rank/predicate for `AlertObservation`, feed it the merged alert list from F07-1's helper (not just `buildZoneAlerts`), and keep the `interrupt === 'none'` short-circuit first. If a full merged set is too broad, start with a documented per-kind allowlist (health, withdrawal, security/fire, power, cash).
- **Regression addition:** `interrupt:'none'` with a critical merged alert still returns false, and a warn-level zone alert still does not wake.
- **Positive regression scenario:** a high-severity security/fire alert during a 5-day sleep → wakes at the next morning with `critical_alert` and the alert id.
- **Negative regression scenario:** warn-level zone noise → still does not wake.

## F07-3 (Low, corrected) — `quietDayHint` duplicates terminal work-order statuses

- **File/symbol:** `src/farmbench/engine/realism/zone-observation.ts` (lines 95-103); the canonical `TERMINAL_WORK_ORDER_STATUSES` is now exported from `src/farmbench/engine/observe-views.ts:31`, and `src/farmbench/runner/phase-advance.ts:32` holds another copy.
- **Why:** the terminal-status set is copied rather than imported "to keep the engine/realism dependency one-way". If the canonical set adds a terminal status, quietDayHint can treat a finished order as unfinished (or vice versa) with no test failing.
- **Correction:** the cited owner moved: `observe.ts` imports the constant from `observe-views.ts:31` (`observe.ts:2582`), and the comment at `zone-observation.ts:95` is stale. There are now three copies, not two (`observe-views.ts:31`, `phase-advance.ts:32`, inline at `zone-observation.ts:97-102`). Severity stays Low. (source-verified)
- **Exact fix:** move `TERMINAL_WORK_ORDER_STATUSES` into a shared neutral module both can import.
- **Positive regression scenario:** adding a new terminal status updates both sites.
- **Negative regression scenario:** current statuses unchanged.

## F07-4 (Low, source-verified) — wake predicate is duplicated in two functions

- **File/symbol:** `src/farmbench/engine/realism/zone-observation.ts` (lines 62-69 and 81-86).
- **Why:** `criticalWakeAlerts` filters the list and `shouldWakeEarlyForAlerts` re-implements the same predicate over a passed list. A change to one (e.g. adding a wake-worthy type) can silently diverge from the other.
- **Re-verified:** both predicate copies still exist at `zone-observation.ts:62-69` and `81-86`. (source-verified)
- **Exact fix:** have `shouldWakeEarlyForAlerts` call a shared `isWakeWorthy(alert)` predicate used by both.
- **Positive regression scenario:** adding a wake type updates both call sites.
- **Negative regression scenario:** existing behaviour unchanged.

## What works (not findings)

- `shouldWakeEarlyForAlerts` is consulted by the live sleep path (phase-advance.ts:299-354), not merely published.
- `criticalAlertIds` is live (phase-controller.ts:73-75) and consumed at phase-advance.ts:309, 351.
- `interrupt:'none'` returns false (zone-observation.ts:80); single-phase sleeps return null and never consult the list (phase-controller.ts:53-70).
- `quietDay` is surfaced in the sleep tool result (dispatcher.ts:1569).
- The sleep guard bounds transitions (`wakeInDays * MAX_END_DAY_TRANSITIONS`, phase-advance.ts:335).

## New findings (enhancement pass)

## NEW-01 (Low, source-verified) — `wake_in_days: 1` is advertised as a one-day sleep but advances one phase

- **File/symbol:** `src/farmbench/tools/registry/clock.ts` (description `:20`, validation `:36-50`, preview `:71-78`), `src/farmbench/runner/phase-controller.ts#parseSleepRequest` (`:53-70`), `src/farmbench/runner/dispatcher.ts` (`:1546-1550`, clamp `:837-838`).
- **Why:** the `end_phase` description says "wake_in_days=1-30 requests a multi-day sleep (engine simulates skipped days)" and the handler accepts 1, but `parseSleepRequest` returns null for `wakeInDays <= 1`, so `advanceSleepDays` is never called. The agent gets a sleep envelope claiming `days: 1`, `wouldWakeNow: false`, yet only one phase advances (e.g. morning -> afternoon, not to the next morning) and no wake alerts are consulted. The engine does support a one-day sleep: `clampSleepToHorizon` can return `wakeInDays: 1` and the while loop then advances to the next morning (`dispatcher.ts:837-838`, `phase-advance.ts:317-355`).
- **Fix:** pick one contract. Either accept 1 in `parseSleepRequest` (the engine already handles it and the horizon clamp can produce it), or reject `< 2` in the clock handler and change the description to 2-30 with "wake_in_days=1 is a single phase". Document the choice in `lat.md/runner-internals.md#Phase control and reflection`, which currently says `(1, 30]`.
- **Positive regression scenario:** `end_phase {wake_in_days: 1}` either advances a full day to the next morning with `simulatedDays: 1`, or returns `VALIDATION_ERROR` naming the 2-30 range; in both cases the envelope does not claim a sleep that did not happen.
- **Negative regression scenario:** `wake_in_days: 2-30` keeps the current sleep path and `wake_in_days` omitted stays a single-phase advance.

## Enhancement pass summary

| ID | Original | Disposition | Evidence |
| --- | --- | --- | --- |
| F07-1 | Medium | Confirmed (fix improved) | `zone-observation.ts:94-124`; `observe-views.ts:3392-3457,3619-3628` |
| F07-2 | Medium | Confirmed (fix improved) | `zone-observation.ts:62-69,81-86`; `zone-observability.ts:473-481`; `providers/prompt.ts:264-269` |
| F07-3 | Low | Corrected (owner moved; third copy) | `observe-views.ts:31`; `observe.ts:2582`; `phase-advance.ts:32` |
| F07-4 | Low | Confirmed | `zone-observation.ts:62-69,81-86` |
| NEW-01 | - | New (Low) | `clock.ts:20,36-50,71-78`; `phase-controller.ts:53-70`; `dispatcher.ts:837-838,1546-1550` |

Counts: 3 confirmed, 1 corrected, 0 invalidated, 1 new. All evidence is source-verified; runtime not re-probed.
