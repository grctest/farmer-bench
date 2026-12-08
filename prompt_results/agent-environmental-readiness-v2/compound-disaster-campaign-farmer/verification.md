# Verification - 20 compound-disaster-campaign

## Fixed evidence setup

- Seed: 1 (prompt example)
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorised; no bash used)

## What was verified (source-verified)

- Campaign definitions: `weather-compound-disasters.ts:37-197`
  (`wind_hail_flood_replant` at `:132-165`).
- Schedule resolution and clamping: `weather-compound-disasters.ts:215-245`.
- Active-stage filter: `weather-compound-disasters.ts:247-259`.
- Arming, retainer and persistence: `events.ts:674-728`; tool
  `tools/registry/events.ts:228-341`.
- Step materialisation as events: `events.ts:866-907`.
- Compound factor and stamping: `events.ts:909-915`, `:1442-1448`.
- Hazard counting: `events.ts:1395-1424`.
- Loss factor read: `events.ts:1426-1439`.
- Loss pricing: `events-breadth.ts:128-146`; incident
  `emergency-response.ts:565-608`; agronomy `agronomy.ts:1563`, `:2023`.
- Playbooks and tools: `emergency-response.ts:36-151`, `:184-249`;
  `tools/registry/emergency-response.ts:19-118`.
- Replant wrapper and caller chain: `water-operations.ts:752-785`;
  `replantFieldWorkOrderAlias` has no caller (grep).
- Status tool: `tools/registry/events.ts:185-225`.

## What could not be verified

- The realized P&L of respond-vs-neglect under a seeded campaign (needs a
  dispatcher run).
- Whether the campaign actually re-fires events in year 2 (inferred from the
  absence of any clearing code and year-scoped ids, not run).

## Queries used (grep tool, not rg CLI)

- `applyReplantFieldCompletion|REPLANT_SEED_UNITS|INCIDENT_PLAYBOOKS|compoundEventFactor|activeHazardCount|compoundLossFactor|eventMagnitude`
- `replantFieldWorkOrderAlias`
- `respond_to_incident|replantFieldCompletion|applyReplantFieldCompletion`
- `activeDisasterCampaign|armDisasterCampaign|DisasterCampaign`
- `compoundFactor`

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-verified against current source: campaign definitions and schedule
(`weather-compound-disasters.ts:37-245`), arming/overwrite (`events.ts:674-728`), firing and dedup
(`events.ts:866-907`), compound counting and factor (`events.ts:909-915,1395-1448`), status tool
(`tools/registry/events.ts:180-225`), replant chain (`water-operations.ts:752-785`) and playbook tools
(`emergency-response.ts:36-151`, `tools/registry/emergency-response.ts`).

Corrections: the status tool is `get_disaster_campaign`, not `get_compound_disaster_status`
(`tools/registry/events.ts:182`); F20-4's "both false" is now "first false, second imprecise".

Could not be verified: realized P&L of respond-vs-neglect under a seeded campaign; year-2 re-firing
(inferred from code, not run).

Queries used: `activeDisasterCampaign`, `startDisasterCampaign|armDisasterCampaign`,
`applyReplantFieldCompletion|replantFieldWorkOrderAlias`, `compoundFactor`, plus direct reads.

Evidence classes added: none beyond source-verified; runtime not re-probed (seed 42 fixed setup,
"standard diversified farm", 365 days).
