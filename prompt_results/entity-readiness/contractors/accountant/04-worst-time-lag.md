# 04 — Worst time to engage and lag consequences

## Scope

Check what happens when the accountant is engaged too late (inside the last
five days before a decision or after the year boundary) or too early (stale by
filing time): that the lag cannot be bypassed, that the reply cannot be
backdated or caller-completed, and that the guard paths are safe.

## Evidence matrix

| Case | Code path | Outcome | Check | Evidence |
|---|---|---|---|---|
| Request day 360, lag 5 | `addInfoDays` → `arrival` day 365 (same year) | allowed; resolves at Night of day 365 | pass | source-verified |
| Request day 361+, lag 5 | `arrival.yearIndex > clock.yearIndex` | `VALIDATION_ERROR` with `field: 'arrivalYearIndex'`, `reason: 'reply would fall outside the 365-day run horizon'`; state unchanged; no fee posted | pass | source-verified |
| Request inside last five days of the day-30 review window (day 26–30) | no special check | accepted; reply day 31–35 is outside the day 1–30 window (still usable at day 275+) | consequence as designed (agent's fault), but not blocked | source-verified |
| Too early (day 1, file day 300) | `consultationIsFresh` uses 90 days from arrival | observation says expired day 96; **lender gate still accepts** | fail (ACC-03) | source-verified |
| Caller-supplied arrival/completion day | tool schema has no arrival/day field; handler derives arrival from `lagDays` | cannot be forged | pass | source-verified |
| Backdating to day 0 | request uses `state.clock`; no caller date exists | cannot be forged | pass | source-verified |
| Phase lock | `manage_consultation` phase `M/A/E`; Night is non-interactive | `PHASE_NOT_ALLOWED` outside M/A/E | pass | source-verified |

## Detail

`requestConsultation` computes

```ts
const arrival = addInfoDays({ yearIndex: clock.yearIndex, day: clock.day },
                            specialist.lagDays);
if (arrival.yearIndex > clock.yearIndex) return VALIDATION_ERROR ...
```

The tool schema has no arrival/completion field, so a caller cannot set the
reply date or reduce the 5-day lag. The dispatcher's phase check forbids
invoking the consult tool at night (`PHASE_NOT_ALLOWED`, with
`enablingTool: 'advance_one_day'`).

Late requests are handled safely at the boundary: a request whose arrival
would spill into the next crop year is rejected with a specific structured
`VALIDATION_ERROR` and leaves cash untouched. A request that arrives on or
before day 365 resolves on the Night of its arrival day; the reply is then
observable but stale for next year (`resolveProjectionArtifact` requires the
same year).

The "too early" case is where the loop is inconsistent: the freshness stamp
exists, and the observation enforces it (`consultationAlerts` splits advice
into `ready` and `expired` using `consultationIsFresh`), but the lender gate
does not (`resolveProjectionArtifact` checks only `basisYearIndex`). An agent
that obeys the "rebook before relying on stale advice" alert is forced to pay
another 20,000¢ even though the old artifact is still accepted.

## Status

**Partially functional** (source-verified).

- Lag, boundary and phase guards are safe.
- Staleness is not enforced at the consuming gate (ACC-03).

## Findings

- ACC-03 (High).
