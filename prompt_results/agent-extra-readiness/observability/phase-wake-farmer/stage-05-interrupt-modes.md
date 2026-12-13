# Stage 5 - Interrupt modes

## Contract

`critical` wakes for critical alerts, `none` never wakes, and single-phase
sleeps are unchanged (`lat.md/runner-internals.md#Phase control and
reflection`).

## What works (source-verified)

- `parseSleepRequest` defaults to `critical` and maps only an explicit
  `'none'` to `none` (`runner/phase-controller.ts:53-70`).
- `shouldWakeEarlyForAlerts(alerts, 'none')` returns false unconditionally
  (`realism/zone-observation.ts:98-104`), and both wake checks in
  `advanceSleepDays` are guarded by `request.interrupt === 'critical'`
  (`phase-advance.ts:299-312,340-355`).
- `wake_in_days` 1 (or omitted) is a single-phase advance: `parseSleepRequest`
  returns null (`phase-controller.ts:57-64`) and the tool preview reports no
  wake triggers (`tools/registry/clock.ts:72-78`).
- Bankruptcy still stops a `none` sleep because the freeze check is independent
  of the interrupt mode (`phase-advance.ts:317-326`); this is correct - a
  frozen clock must not be skipped.

## What is broken or missing

- The modes only gate the narrow wake set; `critical` does not mean "any
  critical alert" (Stage 2, P-01).

## Evidence

| Claim | Source |
| --- | --- |
| Mode parsing | `phase-controller.ts:53-70` |
| `none` never wakes | `realism/zone-observation.ts:98-104`; `phase-advance.ts:299-312,340-355` |
| Single-phase unchanged | `phase-controller.ts:57-64`; `clock.ts:72-78` |
| Bankruptcy independent | `phase-advance.ts:317-326` |

Live mode behavior: **not re-probed**.
