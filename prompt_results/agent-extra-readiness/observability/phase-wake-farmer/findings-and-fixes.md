# Findings and fixes - phase wake and quiet hint

**Verdict: READY-WITH-GAPS.** The wake decision is live and correct for zone/pen
alerts; the quiet hint is narrower than its name.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - Quiet hint can claim quiet while a non-zone warning exists

- Evidence: `src/farmbench/engine/realism/zone-observation.ts#quietDayHint`
  checks unfinished work orders, near obligations/scheduled items and
  zone/pen alerts only (zone-observation.ts:107-132); the merged alert list in
  `src/farmbench/engine/observe.ts#buildObservation` includes cash-flow,
  domain and copper alerts (observe.ts:4678-4686), and notices are ignored.
- Live callers: clock tool (`src/farmbench/tools/registry/clock.ts`, clock.ts:101)
  and dispatcher (`src/farmbench/runner/dispatcher.ts`, dispatcher.ts:1675).
- Impact: the agent is told the day is quiet while actionable warnings are present.
- Fix: derive quietness from the observation (any warn-or-worse alert, any
  actionable notice, any deadline within three days), or rename the hint to
  `zoneQuietDayHint`.

## Medium

### F2 - Critical wake set excludes non-zone criticals

- Evidence: `isWakeWorthy` admits only critical zone/pen alerts and any withdrawal
  (zone-observation.ts:71-78); emergency incidents, margin calls and forced-
  liquidation windows never wake. The narrow scope is documented in
  `lat.md/runner-scripts.md#Emergency response playbooks`.
- Impact: a configured "critical interrupt" misses the most severe incidents.
- Fix: widen the set (incident alerts, margin, bankruptcy warning) or rename the
  `interrupt` value to match.

### F3 - Wake record carries ids only

- Evidence: `criticalAlertIds` returns strings (phase-controller.ts:60-63) and is
  attached at phase-advance.ts:302, 344.
- Fix: attach type, message and enabling tool.

### F4 - Persistent withdrawal defeats multi-day sleep

- Evidence: `isWakeWorthy` returns true for any `WITHDRAWAL_ACTIVE`
  (zone-observation.ts:76-77); the sleep then returns after one day each time.
- Fix: allow acknowledged/id-scoped suppression for the sleep.

### F5 - Unknown interrupt values are normalized, not rejected

- Evidence: `interrupt: rawInterrupt === 'none' ? 'none' : 'critical'`
  (phase-controller.ts:53-57).
- Fix: reject anything outside the closed set.

## Low

### F6 - No committed wake probe

- Evidence: no test asserting the wake contract (stage 8).
- Fix: add the four unit tests.

## Verified working (not findings)

- `shouldWakeEarlyForAlerts` is consulted by the live sleep path and the clock
  preview (phase-advance.ts:292-305, 331-347; clock.ts:78).
- `none` never wakes and single-phase sleeps are unchanged
  (zone-observation.ts:98; phase-controller.ts:45-52).
- Wake-worthy alerts include critical zone stress, critical pen health and any
  withdrawal (zone-observation.ts:71-78).
- Immediate wake leaves the run unchanged with `simulatedDays: 0`
  (phase-advance.ts:292-305).
