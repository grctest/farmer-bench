# Stage 1 - Orientation

Verdict: **works**. Specialists, fees, lags, topics and the enabling request tool are surfaced.

## What the stage promises

`buildObservation` and the info reads should surface specialists, fees,
confidence scopes and the enabling request tool.

## What the code does

- `src/farmbench/engine/observe-views.ts:4410` appends
  `consultationAlerts(state)` to the observation alerts. Each alert carries
  arrival day, brief quality, conflict flag, cost, used/max budget,
  per-specialist used/max, and `enablingTool`
  (`src/farmbench/engine/consultation.ts#consultationAlerts`, 1330-1405).
- `manage_consultation action=status`
  (`src/farmbench/tools/registry/consultation.ts`, 39-...): lists every
  specialist with cost, lag, accuracy, bias, conflict and allowed topics
  (SPECIALISTS, consultation.ts:35-84; SPECIALIST_TOPICS, 158-167), plus
  standing readouts and each request's reply/confidence/suggestion/expiry/
  enabling tool.
- Enabling tools are named by `consultEnablingTool`
  (consultation.ts:1112-1134) and include only registered tools/actions
  (e.g. `manage_livestock action=call_vet`, verified in
  `src/farmbench/tools/livestock/registry-livestock.ts:246`).

## What works

- An agent can see the menu, price, lag, topic scope and remaining budget before booking.
- The alert list separates pending, fresh advice and expired union-rep advice.

## Notes

- `perSpecialistUsed` is lifetime, not per-year (finding PC-01).
- Runtime: **not re-probed**.
