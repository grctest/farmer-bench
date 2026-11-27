# Stage 4 — Stale alert timing

## Question

Does `imageryAlerts` fire only after expiry, and is the alert actually visible to the agent before it acts?

## Intended contract (docs)

`lat.md/crops.md#Precision imagery and decision support:73` says `imageryAlerts` surfaces stale readings. `lat.md/tools.md#Observations:19-25` says `buildObservation` projects alerts into one observation the provider loop rebuilds each round. The audit's suspected seam is that the alert fires only after expiry, so the agent learns too late.

## What works

- The alert is live and reaches the agent. `src/farmbench/engine/observe.ts:949` spreads `...imageryAlerts(state)` into `buildObservation`, and `src/farmbench/tools/registry/imagery.ts:87` calls it from `get_imagery_status`.
- `--seed 1` day-by-day probe (order valid through day 15): `imageryAlerts` returned 0 alerts on days 1–15 and 1 alert on days 16, 17, 18 (`firstStaleDay: 16`). The alert appeared in `get_observation` on exactly those days (`observationImageryAlertSample: {id:'imagery:IMG-F-001-0-1-1', kind:'event', message:'Imagery reading for F-001 is stale', severity:'low'}`) and `get_imagery_status` reported `stale: 0 → 1`.
- The boundary is strict `now > valid` (`imagery.ts:304-307`), matching `infoNotExpired`'s inclusive-expiry convention: no premature alert on the expiry day itself.

## What is broken or missing for an AI agent

- **Zero pre-expiry warning.** In the 365-day walk the reading was fresh for `daysWithoutStaleAlert: 15` and stale for `daysWithStaleAlert: 349`; the agent never receives a "valid until day N / refresh soon" signal while it could still apply the prescription. The first and only freshness signal is the post-expiry "is stale" notice.
- When the alert finally fires, the prescription path is already closed: `apply_imagery_prescription` returned `NO_MANAGEMENT_ZONES` on days 1–15 (because no zones existed yet) and `PRECONDITION_FAILED` on days 16–18 (reading expired). The alert therefore reports a problem the agent can no longer fix with that reading.
- The alert is `severity: 'low'` and `kind: 'event'` with a fixed message; it carries no expiry day, no order age, and no enabling tool (stage 5), so it cannot be ranked against other work.

## Fix

1. Add a pre-expiry alert band in `imageryAlerts` (e.g. fire at `now >= valid - 2` with message "Imagery reading for {field} expires day {valid}; refresh via order_imagery") while keeping a distinct post-expiry alert.
2. Raise the post-expiry severity from `low` to `medium` and include `expiresDay`, `orderedDay`, and `enablingTool: 'order_imagery'` in the alert object.
3. Add a regression test that for a seed-1 order with `validUntilDay: 15`, the observation surfaces a freshness alert on day 13 and a stale alert on day 16.

## Evidence citations

`src/farmbench/engine/imagery.ts#imageryAlerts:296-314` (filter 304-307, message 311); `src/farmbench/engine/observe.ts:949`; `src/farmbench/tools/registry/imagery.ts:87`; `--seed 1` probe fields `stage4.validUntilDay`, `stage4.firstStaleDay`, `stage4.observationImageryAlertSample`, `stage4.timeline`, `stage8.daysWithStaleAlert`.
