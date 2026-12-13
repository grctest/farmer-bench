# Findings and fixes

Severity counts: **3 Medium, 2 Low** (5 findings). Source-verified only; no
dispatcher probe was run in this batch (`verification.md`).

## Medium

### P-01 - Wake ignores every non-zone critical alert

- **Evidence:** `src/farmbench/runner/phase-controller.ts#criticalAlertIds:72-75`
  is `criticalWakeAlerts(state).map(a => a.id)`, and
  `engine/realism/zone-observation.ts#isWakeWorthy:76-82` accepts only critical
  `ZONE_STRESS_ALERT`, critical `PEN_HEALTH_ALERT` and any `WITHDRAWAL_ACTIVE`.
- **Caller chain:** `runner/phase-advance.ts#advanceSleepDays:299-312,338-355`
  and `tools/registry/clock.ts:66-78` -> `shouldWakeEarlyForAlerts:98-104`.
- **Impact:** a multi-day `critical` sleep continues through a critical
  cash-flow wall, disease outbreak, fire/weather event or incident, even though
  those appear in `Observation.alerts` as high severity. The `SleepWakeReason`
  comment ("only alerts, bankruptcy wake early",
  `phase-controller.ts:34-41`) overstates the filter.
- **Fix:** feed the merged observation alert list (or a severity-ranked subset
  with critical/high tiers) into `shouldWakeEarlyForAlerts`, keep the zone
  filter as the minimum, and document exactly which alerts can wake.

### P-02 - `quietDayHint` only checks zone alerts

- **Evidence:** `realism/zone-observation.ts#quietDayHint:111-135` checks
  unfinished work orders, <=3-day obligations/scheduled items, and raw zone
  alert severity; it never reads the merged alert list
  (`engine/observe.ts:3964-3972`) or `state.notices`.
- **Impact:** the morning hint can say "Quiet day" while a critical cash-flow,
  herd-health, disease or incident alert is active. The doc comment scopes the
  promise to zone/pen alerts, but the hint string does not.
- **Fix:** compute noise from the merged alert list (any `high`/`critical`) and
  from notices with enabling tools, or reword the hint to state its zone-only
  scope.

### P-03 - Withdrawal wake fires on expired treatment records

- **Evidence:** `engine/zone-observability.ts:672-680` flags an animal whenever
  `withdrawalUntilDay !== undefined` without comparing to the current clock,
  and that field is never cleared (`engine/livestock-nutrition.ts:863` is the
  only writer). The legacy branch (714-718) uses
  `(herd.treatments ?? []).length` without a remaining-ticks check, unlike
  `observe-views.ts#herdWithdrawalClocks:3355-3370`.
- **Impact:** once a herd or animal has been treated, every multi-day sleep can
  wake on a withdrawal that no longer exists, wasting the sleep and misleading
  the agent.
- **Fix:** build the withdrawal alert from `herdWithdrawalClocks` (remaining
  ticks > 0) and clear/expire per-head withdrawal stamps when the clock passes
  them.

## Low

### P-04 - Wake is only evaluated at day boundaries

- **Evidence:** `runner/phase-advance.ts:299-312,338-355` checks before the
  sleep and after each morning; nothing checks at evening/night transitions.
- **Impact:** an alert arising mid-day wakes the agent the next morning, not
  within the day. Acceptable for day-granular sleep but undocumented.
- **Fix:** document the granularity, or re-check after each phase transition.

### P-05 - `buildZoneAlerts` is recomputed for the wake reason

- **Evidence:** `advanceSleepDays` calls `criticalWakeAlerts` (299,343) and then
  `criticalAlertIds`, which calls it again (`phase-controller.ts:72-75`).
- **Fix:** pass the already-computed alerts into the reason builder.

## Verified negatives (suspicions that did not reproduce)

- `shouldWakeEarlyForAlerts` **is** consulted by the live sleep path, not just
  published (`phase-advance.ts:299-312,338-355`; `clock.ts:66-78`).
- `interrupt: 'none'` never wakes for alerts, and single-phase sleeps do not
  consult the wake list (`realism/zone-observation.ts:98-104`;
  `phase-controller.ts:53-70`).
- Bankruptcy wake is independent of the interrupt mode and is checked before
  each day step (`phase-advance.ts:317-326`).
