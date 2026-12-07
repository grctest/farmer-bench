# Findings and fixes — phase-wake farmer

Severity-ranked. Evidence class `source-verified` = proved by reading `file:line`; runtime not re-probed.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 2 |

## F07-1 (Medium, source-verified) — `quietDayHint` ignores non-zone warn-or-worse alerts

- **File/symbol:** `src/farmbench/engine/realism/zone-observation.ts#quietDayHint` (lines 94-124).
- **Why:** the "quiet" test is: no unfinished work orders, no obligation/scheduled deadline within 3 days, and no warn-or-worse alert **from `buildZoneAlerts` only** (line 119). Non-zone warn/high alerts are not consulted: e.g. the high-severity `cash_flow:payable_wall` alert (observe-views.ts:3619-3628), herd-health alerts (`herd-health-programme.ts`), wildlife, security and emergency alerts. If none of those coincides with a ≤3-day deadline, `quietDayHint` returns "Quiet day" while a high-severity alert is present. Stage 6 requires null whenever a warn-or-worse alert exists.
- **Exact fix:** compute the noisy check over the same merged alert set the observation publishes (or at least over all `*Alerts` feeds), not just `buildZoneAlerts`; e.g. pass the observation's alert list into `quietDayHint`.
- **Positive regression scenario:** a `cash_flow:payable_wall` high alert with no near deadline → `quietDayHint` returns null.
- **Negative regression scenario:** truly quiet state (no alerts, no deadlines) → hint still returned.

## F07-2 (Medium, source-verified) — the `critical` interrupt only honours zone/pen/withdrawal alerts

- **File/symbol:** `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts` / `#shouldWakeEarlyForAlerts` (lines 62-87).
- **Why:** both filter to critical `ZONE_STRESS_ALERT`, critical `PEN_HEALTH_ALERT`, or any `WITHDRAWAL_ACTIVE`. A high-severity alert in any other domain (cash shortfall, fire/security, disease outbreak, power outage, barn heat) never shortens a multi-day sleep. The behaviour is documented (engine-support.md:73), but an agent requesting `interrupt:'critical'` reasonably expects all critical events to wake it; this is a functional gap for agentic readiness.
- **Exact fix:** broaden the wake predicate to the same critical tier the prompt uses (`isCriticalAlert`), optionally with a per-domain allowlist so `none` still never wakes.
- **Positive regression scenario:** a high-severity security/fire alert during a 5-day sleep → wakes at the next morning with `critical_alert` and the alert id.
- **Negative regression scenario:** warn-level zone noise → still does not wake.

## F07-3 (Low, source-verified) — `quietDayHint` duplicates terminal work-order statuses

- **File/symbol:** `src/farmbench/engine/realism/zone-observation.ts` (lines 95-103); comment says keep in sync with `TERMINAL_WORK_ORDER_STATUSES` in observe.ts.
- **Why:** the terminal-status set is copied rather than imported "to keep the engine/realism dependency one-way". If observe.ts adds a terminal status, quietDayHint can treat a finished order as unfinished (or vice versa) with no test failing.
- **Exact fix:** move `TERMINAL_WORK_ORDER_STATUSES` into a shared neutral module both can import.
- **Positive regression scenario:** adding a new terminal status updates both sites.
- **Negative regression scenario:** current statuses unchanged.

## F07-4 (Low, source-verified) — wake predicate is duplicated in two functions

- **File/symbol:** `src/farmbench/engine/realism/zone-observation.ts` (lines 62-69 and 81-86).
- **Why:** `criticalWakeAlerts` filters the list and `shouldWakeEarlyForAlerts` re-implements the same predicate over a passed list. A change to one (e.g. adding a wake-worthy type) can silently diverge from the other.
- **Exact fix:** have `shouldWakeEarlyForAlerts` call a shared `isWakeWorthy(alert)` predicate used by both.
- **Positive regression scenario:** adding a wake type updates both call sites.
- **Negative regression scenario:** existing behaviour unchanged.

## What works (not findings)

- `shouldWakeEarlyForAlerts` is consulted by the live sleep path (phase-advance.ts:299-354), not merely published.
- `criticalAlertIds` is live (phase-controller.ts:73-75) and consumed at phase-advance.ts:309, 351.
- `interrupt:'none'` returns false (zone-observation.ts:80); single-phase sleeps return null and never consult the list (phase-controller.ts:53-70).
- `quietDay` is surfaced in the sleep tool result (dispatcher.ts:1569).
- The sleep guard bounds transitions (`wakeInDays * MAX_END_DAY_TRANSITIONS`, phase-advance.ts:335).
