# Stage 3 - Zone wake alerts

## Contract

`criticalWakeAlerts` defines the critical zone, pen and withdrawal filter.

## What works (source-verified)

`src/farmbench/engine/realism/zone-observation.ts`:

- `isWakeWorthy` (76-82) accepts a critical `ZONE_STRESS_ALERT`, a critical
  `PEN_HEALTH_ALERT`, or any `WITHDRAWAL_ACTIVE`.
- `criticalWakeAlerts` (89-91) filters `buildZoneAlerts(state)` by it.
- `buildZoneAlerts` (`engine/zone-observability.ts:544+`) produces
  `ZONE_STRESS_ALERT` with severity `critical` at stress >= 0.7 (590-605),
  `PEN_HEALTH_ALERT` critical below 40% health (640-665), and
  `WITHDRAWAL_ACTIVE` for treated/isolated head (668-718).
- The filter is shared by the sleep preview (`tools/registry/clock.ts:66-78`)
  and the executed path (`phase-advance.ts:299-312,338-355`).

## What is broken or missing

- **P-03 (Medium): `WITHDRAWAL_ACTIVE` fires after the withdrawal has expired.**
  The per-head branch (zone-observability.ts:672-680) treats any animal with
  `withdrawalUntilDay !== undefined` as blocked without comparing it to the
  current clock, and `withdrawalUntilDay` is never cleared once written
  (`engine/livestock-nutrition.ts:863` is the only writer; no removal exists).
  The legacy branch (714-718) uses `(herd.treatments ?? []).length` without
  checking remaining ticks, unlike `herdWithdrawalClocks`, which filters
  `ticksRemaining > 0` (`observe-views.ts:3355-3370`). Any herd that was ever
  treated can therefore wake every multi-day sleep indefinitely.
- **P-01 (Medium):** only zone alerts are considered (Stage 2).

## Evidence

| Claim | Source |
| --- | --- |
| Wake filter | `realism/zone-observability.ts:76-91` |
| Critical zone/pen thresholds | `zone-observability.ts:590-605,640-665` |
| Withdrawal producers | `zone-observability.ts:668-718` |
| No expiry comparison | `zone-observability.ts:677` |
| Treatment-based branch | `zone-observability.ts:714-718` vs `observe-views.ts:3355-3370` |

Whether an expired treatment still wakes a sleep in a live run: **not
re-probed**.
