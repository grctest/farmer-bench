# 05 — Playbooks

> Prompt stage: are incident playbooks reachable and do they produce real response actions
> (scouting, claims, replanning)?

## Design intent (from lat.md)

- `lat.md/tool-domains.md` / `lat.md/tool-catalog.md` — the emergency-response registration exposes
  incident opening, response and status in the `operations` domain.
- Incident playbooks are declared in `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` and
  are meant to charge real costs and mutate real assets.

## Source verification — `source-verified`

`INCIDENT_PLAYBOOKS` publishes 8 playbooks. The compound-relevant ones:

| kind | deadlineDays | lossPerDayCents | actions (cost cents) |
|---|---|---|---|
| wind | 1 | 14,000 | scout_stand 900, secure_structures 1,600, file_claim 1,200 |
| hail | 1 | 16,000 | scout_stand 900, file_claim 1,200, prepare_replant 1,500 |
| flood | 2 | 22,000 | move_machinery 3,500, sandbag 2,500, pump 3,000 |
| power_outage | 1 | 12,000 | start_generator 1,800, check_cold_chain 1,400 |
| replant_squeeze | 3 | 10,000 | get_replant_advice 600, order_seed 2,200, replant_field 3,200 |

Tool surface (`src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries`):

- `open_incident` (order 95.1, phase `M/A/E`) — opens an incident; rejects unknown kinds.
- `respond_to_incident` (95.2) — hand-written closed schema (`incident_id`, `action`, `asset_ids`),
  charges the action cost through a once-keyed ledger posting (`settlement:incident-response:<id>:<action>`)
  and applies the asset effect; exposes `remainingActions`, `deadlineDay`, `lossPerDayCents`,
  `enablingTool`, and a `responseScore` when the incident is event-linked.
- `get_incident_status` (95.3, read-only) — incidents, alerts, `containmentPct`.

`applyPlaybookAssetEffect` reads real state:
- `flood`/`move_machinery` stamps `floodSafe` + protection-day on machines,
- `flood`/`sandbag` stamps `floodProtected` on structures,
- `replant_squeeze`/`order_seed` mints a `seed-replant-*` lot of `REPLANT_SEED_UNITS` (100),
- `replant_squeeze`/`replant_field` resets the first `stage === 'failed'` field to `planted` with
  `cumulativeQuality = REPLANT_YIELD_FACTOR` (0.85) and population factor ×0.85, consuming 100 seed units.

Unmitigated loss is settled nightly by `advanceIncidentsNight`: `lossPerDayCents * (1 - containment*0.75) * compoundFactor`
per `deadlineDays` window, once-keyed, capped at `MAX_UNMITIGATED_LOSSES = 4`, escalating the incident.

## Runtime probe — `runtime-probed`

Seed 1, `hail_replant_squeeze` campaign armed, incidents auto-opened for `power_outage` and
`replant_squeeze`:

```
respond get_replant_advice -> OK, charges 600
respond order_seed         -> OK, charges 2,200, mints seed-replant-0-13-corn (qty 100)
respond replant_field      -> OK, contained=true, responseScore=0.6, charges 3,200
field cropStand afterwards -> still 'none'
```

So the playbook is reachable, charges real cash, records the actions and mints the seed lot; but
`replant_field` "contained" an incident without touching any field because there was no `failed` stand
(see 06-replant-squeeze.md and F6).

## Verdict — Partial

- Reachability: **working** (all three tools registered, phase-gated and dispatchable; the
  compound-step incidents auto-open with the right kinds and a real `eventId`).
- Real actions: **partial**. Costs and containment/loss math are real; flood asset protection is real;
  `replant_field` reports success while no-oping on a farm without a failed stand.
- Gap F7: `respond_to_incident` returns `deadlineDay: clock.day + profile.deadlineDays` computed from the
  response time, not the incident's opened deadline. Probe: an incident opened day 3 (3-day deadline,
  alert says day 6) returned `deadlineDay: 16` when answered on day 13, and `deadlineTick` stayed 23
  (the event expiry). Three different "deadline" values on one incident.
- Low-risk note: auto-open de-duplicates only by `NOTICE-INCIDENT-<KIND>-<year>-<day>` id (`events.ts`), so two
  same-kind steps landing on the same day would silently keep only the first incident. No shipped
  campaign currently does this, so it is low risk.
