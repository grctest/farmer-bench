# Stage 5 — Nightly progression

Question: do unmitigated incidents worsen and damage assets each night?

## Design intent

`lat.md/environmental-systems.md` says scheduled obligations have penalties and notices; `lat.md/events-markets.md#Events` says events settle at night.

## What works (source-verified)

- `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` (`:412-467`) computes `now - opened` and, for an `open` incident past `deadlineDays` (2 for flood), posts one `losses`/`cash` charge of `round(22_000 * (1 - containment * 0.75))` cents, sets `status: 'escalated'`, `lossPosted: true` and `lastLossDay` (`:425-455`). Partial mitigation reduces loss proportionally to actions completed (`:161-167`).
- It is wired into the shared Night pass: `src/farmbench/engine/labor-system.ts:14` imports it and `:689` calls `advanceIncidentsNight(next, clock)`, so owner-only farms also progress incidents.
- `incidentAlerts` (`:469-496`) surfaces open/escalated incidents with remaining actions and a high severity; `incidentContainmentRate` (`:498-505`) reports a bounded 0–100 share.
- Escalation raises subsequent response cost by 1.5× (`respondToIncident`, `:335`).

## What is broken / missing for an AI agent

- `advanceIncidentsNight` posts the loss **once** and then never again (status becomes `escalated`, and `:425` returns early for non-`open` incidents). Despite `lossPerDayCents` being named "per day", an indefinitely ignored incident costs 22,000 cents once, not 22,000 per day. This materially weakens the "punish neglect" claim.
- There is no nightly re-escalation for an already-escalated incident, so mitigation after the deadline still works (at 1.5×) with no compounding.
- `lossPosted` is set but not published in `observe.ts#buildObservation` incident rows (`:2032-2040`), so the agent cannot tell whether the loss already hit cash.

## How to fix

- Either post the loss on each night past the deadline (with a cap) or rename the field to `lossOnEscalationCents` and document one-shot semantics.
- Publish `lossPosted` and `lastLossDay` in the incident observation block.
