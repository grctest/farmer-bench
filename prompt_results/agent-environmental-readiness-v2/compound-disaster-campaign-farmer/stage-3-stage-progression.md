# Stage 3 — Stage progression

**Verdict: Staged events fire; incident handoff covers only flood/outage.**

## Design intent

`lat.md/events-markets.md#Events` expects each campaign stage to fire in sequence and be visible to the agent.

## What works

- [source-verified] `events.ts:567-630` iterates `activeCompoundDisasters(campaign.campaignId, campaign.startDay, clock.day)`, fires a real event per stage on its start day, and stamps a `compoundFactor` on overlapping events (`:610-619`).
- [source-verified] `events.ts:383-403` (current file) creates events with campaign id in the id and affected systems.

## What is broken or missing for the agent

- [source-verified] `events.ts:752-766` opens an incident only for `flood` or ids in `STORM_OUTAGE_EVENT_IDS` / `power_outage` (`events.ts:247-257`); hail maps to a `power_outage` incident, wind and `replant_squeeze` are skipped, so their playbooks never auto-open (M3).

## How to fix

- Extend the mapping to `hail -> hail`, `wind -> wind`, `replant_squeeze -> replant_squeeze`, preserving the per-day handoff notice id.

## Renewal (current source)

Stage is fully functional: `events.ts:567-630` fires a real event per campaign stage with a `compoundFactor`, and `events.ts:509-510,806-809` now maps hail and wind to incidents. Former M3 is resolved; `replant_squeeze` still relies on the playbook rather than an auto-opened incident.
