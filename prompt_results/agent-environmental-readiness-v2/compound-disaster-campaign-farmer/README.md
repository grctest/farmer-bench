# Compound-disaster-campaign farmer - environmental readiness audit (re-audit)

Lens: scheduled wind->hail->flood->replant-squeeze campaigns stacking hazards
and amplifying overlapping events. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified** (read in current `src/` / `lat.md`),
**committed-artifact**, **runtime-probed**, **historical**. This re-audit is
static: no `bun test`, no full check chain and no 365-day season run was
executed, so there is no runtime-probed evidence in this report.

This run repeats the audit after remediation. Every previous finding was
re-decided against current code, and the prompt's remediation claims were
verified individually (see `findings-and-fixes.md`).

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

The campaign tech tree is real and mostly wired: catalogued campaigns, a
deterministic schedule, deduped event materialisation with `campaignId` and
`rawSeverity`, a correct `compoundEventFactor`, incident auto-opening, once-keyed
playbook settlement and a priced replant action. The re-audit found **no fully
resolved previous finding**: M1 is partially resolved (raw severity now reaches
observation summaries, not loss pricing); H1, M2, M3, M4, L1 and L2 remain.

It also found **10 new issues**, two of them High: the documented
`createRun({ disasterCampaign })` path throws `CAMPAIGN_ALREADY_ARMED` because
the config is persisted before the retainer is armed (N1), and campaign
schedules can overflow the 365-day season while the arm guard compares days
without a year (N2). The compounding story is still weakened by first-active
reads in four different modules, a pre-compound severity cap that neutralises
amplification for the strongest hazards, and a replant action with no integrity
gates. Counts: 2 High, 10 Medium, 5 Low open; 7 carried findings (1 partial) and
10 new.

## Key sources

`src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS`,
`#compoundDisasterSchedule`, `#activeCompoundDisasters`;
`src/farmbench/engine/events.ts#createEventSystem`, `#compoundEventFactor`,
`#compoundLossFactor`, `#activeHazardCount`, `#armDisasterCampaign`,
`#eventSeverityMagnitude`;
`src/farmbench/engine/events-breadth.ts#eventMagnitude`, `#eventLossCents`,
`#summarizeEventBreadth`;
`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`,
`#advanceIncidentsNight`, `#applyPlaybookAssetEffect`;
`src/farmbench/tools/registry/events.ts#eventsToolEntries`;
`src/farmbench/engine/facade.ts#createRun`;
`src/farmbench/engine/observe-views.ts#projectExternalities`;
`lat.md/weather.md#Climate regimes`, `lat.md/events-markets.md#Events`,
`lat.md/runner-scripts.md#Emergency response playbooks`.
