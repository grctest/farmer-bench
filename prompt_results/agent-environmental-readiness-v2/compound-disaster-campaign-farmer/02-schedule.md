# 02 — Schedule

> Prompt stage: is the wind→hail→flood→replant-squeeze campaign actually scheduled and active on the seeded year?

## Design intent (from lat.md)

- `lat.md/weather.md#Climate regimes` — `COMPOUND_DISASTER_CAMPAIGNS`, `compoundDisasterSchedule` and
  `activeCompoundDisasters` schedule multi-hazard campaigns.
- `lat.md/events-markets.md#Events` — compound campaigns can be armed at cost through
  `armDisasterCampaign` / the `disasterCampaign` run-config selection, whose retainer is charged to
  professional fees.

## Shipped schedule — `source-verified`

`wind_hail_flood_replant` (`src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS`):

| step | offsetDays | durationDays | severity | startDay→endDay (start=4 probe) |
|---|---|---|---|---|
| wind | 0 | 1 | 0.65 | 4→4 |
| hail | 1 | 1 | 0.80 | 5→5 |
| flood | 2 | 2 | 0.70 | 6→7 |
| replant_squeeze | 4 | 3 | 0.75 | 8→10 |

The schedule is real; `compoundDisasterSchedule` validates `startDay` ∈ [1,365] and throws on unknown
campaign ids.

## Is it scheduled on a seeded year? — `runtime-probed`

**No, not by default.** With `createRun({ seed: '1' })` and no `disasterCampaign` option:

```
get_disaster_campaign -> { "active": false, "availableCampaigns": [...] }
```

`runConfig.activeDisasterCampaign` is `undefined` after `createRun` (`facade.ts` only calls
`armDisasterCampaign` when `config.activeDisasterCampaign` is present, and `resolveRunConfig` only copies
`selection.disasterCampaign`). The only in-repo ways to schedule one are:

1. `createRun({ seed, disasterCampaign: { campaignId, startDay } })` — charges the 250,000c retainer at
   run creation (`facade.ts`).
2. The `compound_disaster_year` lifecycle driver — uses `startDisasterCampaign(state, 'hail_replant_squeeze', 90)`
   (`src/farmbench/runner/lifecycle-drivers.ts:846`), **not** the prompt's `wind_hail_flood_replant` and
   without charging the retainer.
3. The agent calls `arm_disaster_campaign` (phase `M/A/E`) — charges 250,000c from `professional_fees`
   to cash.

`arm_disaster_campaign` works and persists state (`runtime-probed`):

```
arm_disaster_campaign {campaignId:'wind_hail_flood_replant', startDay:4} -> OK {costCents:250000}
cash 10,000,000 -> 9,750,000
get_disaster_campaign -> active:true, startDay:4, schedule:[wind 4, hail 5, flood 6-7, replant 8-10]
```

Re-arming while a campaign is still running is refused with `ALREADY_ACTIVE` without re-charging
(`tools/registry/events.ts` "only one campaign may be active" guard), and an expired campaign no longer
blocks a new arm. However, after the last step ends, `get_disaster_campaign` still reports
`active: true` with empty `activeStages` (probe day 14) — there is no "finished" flag.

### Defect: past `startDay` is accepted — `runtime-probed`

`arm_disaster_campaign` validates `startDay > clock.day` **only in the `eventId` branch** (line 267).
The campaign branch has no such check, and `armDisasterCampaign` only checks the 1–365 range. Probe:
advance to day 3, then arm `hail_replant_squeeze` with `startDay: 1`:

```
arm_disaster_campaign -> OK {costCents:250000}   cashDelta -250000
events that fired: day-3 power_outage and replant_squeeze only
hail (day 1) and wind (day 2) were silently skipped
```

The retainer is charged in full for a campaign whose first two hazards can never fire.
See `findings-and-fixes.md` F1.

## Verdict — Partial

- The schedule/read/arm mechanics are real and settle cash into the ledger.
- But the prompt's "wind→hail→flood→replant-squeeze campaign actually scheduled and active on the seeded
  year" is **false by default**: the shipped year starts with no campaign, and the only seeded driver
  arms a different campaign (`hail_replant_squeeze`).
- A past `startDay` charges and silently drops elapsed steps (F1).
