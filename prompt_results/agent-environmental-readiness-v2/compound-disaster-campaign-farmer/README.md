# Compound-disaster-campaign farmer - environmental readiness audit

Lens: scheduled wind->hail->flood->replant-squeeze campaigns stacking hazards
and amplifying overlapping events. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-schedule.md](02-schedule.md) |
| 3 | [03-stage-progression.md](03-stage-progression.md) |
| 4 | [04-compounding.md](04-compounding.md) |
| 5 | [05-playbooks.md](05-playbooks.md) |
| 6 | [06-replant-squeeze.md](06-replant-squeeze.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Campaigns are catalogued, scheduled, visible, and materialised as real events
with a compound factor; playbooks and the replant action exist. But arming in
the past charges and skips, raw step severity is persisted yet never priced,
compound readers take the first event rather than the strongest, and no
campaign is armed by default. One High, four Medium, two Low.

## Key sources

`src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS`,
`#compoundDisasterSchedule`, `#activeCompoundDisasters`;
`src/farmbench/engine/events.ts#createEventSystem`, `#compoundEventFactor`,
`#compoundLossFactor`, `#activeHazardCount`, `#armDisasterCampaign`;
`src/farmbench/engine/events-breadth.ts#eventMagnitude`, `#eventLossCents`;
`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`;
`src/farmbench/tools/registry/events.ts#eventsToolEntries`;
`lat.md/weather.md#Climate regimes`.
