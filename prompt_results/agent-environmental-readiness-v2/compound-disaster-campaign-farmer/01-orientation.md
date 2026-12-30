# 01 — Orientation

> Prompt stage: `get_field_status`, `get_climate`, event reads; does the agent see the scheduled campaign and its stages?

## Design intent (from lat.md)

- `lat.md/weather.md#Climate regimes` — compound campaigns are scheduled by
  `COMPOUND_DISASTER_CAMPAIGNS`, `compoundDisasterSchedule` and `activeCompoundDisasters` in
  `weather-compound-disasters.ts` (re-exported through `weather.ts`), and agents read the active
  **climate regime** through `get_climate` (`advanced-systems.ts#advancedSystemsToolEntries`).
- `lat.md/events-markets.md#Events` — compound campaigns "can additionally be armed at cost through
  `src/farmbench/engine/events.ts#armDisasterCampaign` or a `disasterCampaign` run-config selection,
  whose retainer is charged to professional fees."
- `lat.md/tool-catalog.md#Info, compliance, and systems` — `eventsToolEntries` inspects active events and
  their effects.

## Source verification — `source-verified`

| Surface | Symbol | Result |
|---|---|---|
| Campaign catalogue | `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS` | 5 shipped campaigns incl. `wind_hail_flood_replant` |
| Schedule resolver | `.../weather-compound-disasters.ts#compoundDisasterSchedule` | pure, validates `startDay` 1–365 and campaign id |
| Active-step filter | `.../weather-compound-disasters.ts#activeCompoundDisasters` | calendar-day window, inclusive |
| Campaign read tool | `src/farmbench/tools/registry/events.ts#eventsToolEntries` → `get_disaster_campaign` (order 5.06, phase `*`, read-only) | present, registered |
| Event reads | `get_events`, `get_events_summary`, `get_extreme_outlook` (5 / 5.1 / 5.05) | registered |
| Climate read | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` → `get_climate` | registered; **does not mention the campaign** |
| Observation | `src/farmbench/engine/observe-views.ts#projectWeatherView` → `weather.stormOutlook` | surfaces campaign steps when armed |
| Externalities | `src/farmbench/engine/observe-views.ts#projectExternalities` → `externalities.activeHazardCount`, `campaignId`, `disaster` | surfaces count/id only |

What the agent can see on a fresh `createRun({ seed: '1' })`:

- `get_climate` returns `regime: null` (neutral year zero) and no campaign information.
- `get_disaster_campaign` returns `{ active: false, availableCampaigns: [5 ids] }` — no cost, no
  `enablingTool`, and no indication that arming costs 250,000c.
- `get_observation` returns `weather.stormOutlook` **only when armed**; otherwise the field is absent.
- `get_events action=summary` is **rejected by the provider schema** (see F4): the agent must know to call
  `get_events_summary` instead.

## Runtime probe — `runtime-probed`

Fixed-seed `createRun({ seed: '1' })` + `createSession`, then `invokeTool`:

```
get_disaster_campaign -> OK {"active":false,"availableCampaigns":["derecho_recovery","wet_spring_chain","hail_replant_squeeze","wind_hail_flood_replant","wind_derecho_chain"]}
arm_disaster_campaign {campaignId:'wind_hail_flood_replant', startDay:10} -> OK {costCents:250000}
get_observation -> weather.stormOutlook = {campaignId, steps:[wind/hail/flood/replant_squeeze with active:false, daysUntilStart]}
externalities.activeHazardCount = 0
get_events {action:'summary'} -> VALIDATION_ERROR "must NOT have additional properties"
get_events_summary -> OK {"events":[],"count":0}
```

## Verdict — Partial

The campaign schedule is discoverable **once armed** via `get_disaster_campaign` and (partially) via
`get_observation.weather.stormOutlook`, and the available campaigns are listed when inactive. Gaps:

- `get_climate` — the prompt's named orientation tool — carries no campaign state.
- The inactive `get_disaster_campaign` response omits the retainer (`DISASTER_CAMPAIGN_ARMING_COST_CENTS`,
  250,000c) and the `enablingTool: 'arm_disaster_campaign'` hint (the active response does publish
  `enablingTool`).
- Advertised `get_events action=summary` / `action=chains` cannot be called because the generated schema
  has neither `action` nor `view` (see `findings-and-fixes.md` F4).
- There is no `disasterCampaignSchedule`-style preview of a campaign before paying for it; an agent must
  read the source or arm blindly.
