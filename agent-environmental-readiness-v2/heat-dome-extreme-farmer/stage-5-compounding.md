# Stage 5 — Compounding

**Partially wired.** `compoundEventFactor` is now computed, persisted and exposed, and it amplifies storm/market losses for some events — but a heat dome is not in the storm sets and its crop loss ignores the factor, so compounding is observation-only for this persona.

## Design intent

`lat.md/weather.md#Climate regimes` documents `COMPOUND_DISASTER_CAMPAIGNS`; `lat.md/events-markets#Events` expects overlapping hazards to amplify loss. The persona asks whether the dome interacts through a compound factor.

## What works

- `createEventSystem` counts active + newly triggered events and stores `compoundFactor = compoundEventFactor(count)` on each event (`events.ts:348-357`); `compoundEventFactor(activeCount)` returns a bounded multiplier (`events.ts:728-...`).
- `eventSeverityMagnitude` multiplies severity by `compoundFactor` (`events.ts:88-97`) and is used for grid outages/storm damage (`events.ts:504-538`) and market shocks (`market-system.ts:172`), so compounding has real cash consequences for storms.
- `get_disaster_campaign` reports the active campaign, stages, hazard count and compound factor (`registry/events.ts:145-198`); `buildObservation` exposes `compoundFactor` on the active event view (`observe-views.ts:926-933`; `observe.ts:989`).
- `CAMPAIGN_STEP_EVENT_IDS` maps `heat_wave` campaign steps to `heat_dome` (`events.ts:221`), and `COMPOUND_DISASTER_CAMPAIGNS` can schedule heat steps (`weather.ts#weather-compound-disasters`).

## What is broken / missing for an AI agent

- A heat dome is **not** in `STORM_OUTAGE_EVENT_IDS`/`STORM_DAMAGE_EVENT_IDS` (`events.ts:63-76`), so its `compoundFactor` never reaches grid outage or structure damage.
- Agronomy reads events by id (`isEventActive`, `activeEventSeverity`) and ignores `compoundFactor` (`crop-zones.ts#activeEventSeverity:1132-1147`; `agronomy.ts:590-599,711-720,934-972`), so overlapping heat + drought does not amplify crop quality loss.
- No shipped campaign currently includes a heat step in `COMPOUND_DISASTER_CAMPAIGNS` (prior audit found only `derequoire_recovery`/`wet_spring_chain` variants); the alias exists but an actual heat-dome compound campaign is not guaranteed.

## How to fix

Count distinct active hazards in `createAgronomySystem` and multiply a bounded `compoundEventFactor` into `physicalQuality`/`thermalQuality` when a dome overlaps drought/heat events, persisting the applied factor for audit. Include `heat_dome` in the storm-damage set where appropriate, ship a `heat_dome_compound` campaign, and expose the applied factor in observation.

Citations: [[lat.md/weather#Climate regimes]], [[lat.md/events-markets#Events]], [[lat.md/environmental-systems#Environmental readiness integration]].
