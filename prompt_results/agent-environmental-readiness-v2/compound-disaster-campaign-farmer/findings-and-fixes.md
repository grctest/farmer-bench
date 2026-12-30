# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/20-compound-disaster-campaign-farmer.md`.

Evidence classes: `source-verified` for every symbol/line below; `runtime-probed` where a fixed-seed
(`seed 1`) dispatcher probe was executed (`createRun` → `createSession` → `invokeTool`). Runtime probes
used the public tool surface only.

Findings are ordered by severity. Each names the exact file and symbol.

---

## F1 [High] Arming a campaign with a past `startDay` charges the retainer and silently skips elapsed steps

- **Where**: `src/farmbench/tools/registry/events.ts` (`arm_disaster_campaign` handler, ~line 263–340);
  `src/farmbench/engine/events.ts#armDisasterCampaign` (~line 687).
- **Problem**: the `eventId` branch rejects `startDay <= state.clock.day` (line 267) and returns
  `VALIDATION_ERROR`. The campaign branch has no such check, and `armDisasterCampaign` only bounds
  `startDay` to 1–365. The retainer is posted even when the campaign's early steps have already elapsed.
- **Probe**: at day 3, `arm_disaster_campaign {campaignId:'hail_replant_squeeze', startDay:1}` → `OK`,
  cash −250,000; then `hail` (day 1) and `wind` (day 2) never fired; only day-3 `power_outage` and
  `replant_squeeze` did.
- **Fix**:
  - In `arm_disaster_campaign` (campaign branch, before calling `armDisasterCampaign`), mirror the
    event-branch check:
    ```ts
    if (startDay <= state.clock.day) {
      return { state, code: 'VALIDATION_ERROR', data: { campaignId, startDay, field: 'startDay' } };
    }
    ```
  - Alternatively/additionally, reject inside `src/farmbench/engine/events.ts#armDisasterCampaign`:
    if `startDay < state.clock.day` return `{ ok: false, code: 'CAMPAIGN_START_IN_PAST' }` and map it
    to `VALIDATION_ERROR` in the tool. (Rejecting in the engine keeps non-tool callers safe.)
  - Add a unit test in `tests/unit/engine/event-cycle-integration.test.ts` asserting no ledger posting
    for a past `startDay`.

## F2 [High] No campaign is armed on a seeded year; the seeded driver arms a different campaign

- **Where**: `src/farmbench/engine/facade.ts#createRun` (~line 209);
  `src/farmbench/engine/run-config.ts#resolveRunConfig` (~line 288);
  `src/farmbench/runner/lifecycle-drivers.ts#environmentalEventDriverState` (line 846);
  `src/farmbench/runner/scenario-library.ts` (`compound-disaster-year`).
- **Problem**: `createRun({ seed: '1' })` leaves `runConfig.activeDisasterCampaign` undefined and
  `get_disaster_campaign` reports `{active:false}`. The prompt's wind→hail→flood→replant campaign is
  never scheduled unless a caller passes `disasterCampaign` or pays the agent-facing retainer. The
  `compound_disaster_year` driver arms `hail_replant_squeeze` (hail→wind→replant), not
  `wind_hail_flood_replant`.
- **Probe**: `get_disaster_campaign` on a fresh seed-1 run → `{"active":false,"availableCampaigns":[...]}`.
- **Fix**: choose one operational contract and make it true:
  - If the audit lens expects a scheduled campaign, wire `compound_disaster_year` (and/or the
    `compound-disaster-year` scenario) to `startDisasterCampaign(state, 'wind_hail_flood_replant', 90)`
    and add a run-config default for the scenario id; **or**
  - If arming is intentionally opt-in, document that in `lat.md/events-markets.md` and have
    `get_disaster_campaign` return, when inactive:
    `{ active:false, availableCampaigns, retainerCents: DISASTER_CAMPAIGN_ARMING_COST_CENTS,
       enablingTool: 'arm_disaster_campaign' }`
    so an agent can discover the cost and the action without reading source.

## F3 [High] The `wind_hail_flood_replant` campaign never actually compounds

- **Where**: `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS` (steps);
  `src/farmbench/engine/events.ts#createEventSystem` (~lines 874–925, the campaign step emitter and
  `alreadyActive = activeHazardCount(state)` line 917).
- **Problem**: compounding is computed from previously **live** events at the trigger tick. The
  `wind_hail_flood_replant` step durations (1, 1, 2, 3 days → 4, 4, 8, 12 ticks) expire exactly when the
  next step's night tick runs (wind starts tick 15, expires tick 19; hail fires at tick 19 where
  `19 < 19` is false), so `activeHazardCount(state)` is 0 and every step is stamped
  `compoundFactor = 1`. `get_disaster_campaign` (which counts calendar-day `activeCompoundDisasters`)
  simultaneously reports `compoundFactor = 1.25`, so the public surface contradicts the settlement.
- **Probe**: all four events of `wind_hail_flood_replant` had `compoundFactor = 1` and zero
  `COMPOUND_EVENT_FACTOR` notices; on the same days `get_disaster_campaign` reported 1.25.
  `hail_replant_squeeze` (overlapping steps) correctly stamped 1.25.
- **Fix** (in `createEventSystem`, campaign branch of `events.ts`): compute the factor from the
  campaign's own calendar-day overlap instead of only tick-live events, e.g.:
  ```ts
  const campaignSteps = activeCompoundDisasters(campaign.campaignId, campaign.startDay, clock.day);
  const alreadyActive = activeHazardCount(state, campaignSteps, campaign.campaignId);
  ```
  (i.e. pass the day's `activeCompoundDisasters` into `activeHazardCount`, which already de-duplicates
  step keys against recorded campaign events). Also consider aligning the `durationDays` so a step's
  tick window covers its calendar `endDay` (`expiresAtTick = (startTick - clock.ticks) + durationDays * 4 + 1`
  or `startTick + durationDays * PHASES_PER_DAY`).
  - Add a regression test asserting `compoundFactor > 1` for `wind_hail_flood_replant` at step 2+.

## F4 [Medium] `get_events action=summary` / `action=chains` is advertised but rejected by the provider schema

- **Where**: `src/farmbench/tools/registry/events.ts#eventsToolEntries` `get_events` (description
  promises `action=summary` / `chains`); schema generated by
  `src/farmbench/tools/input-schema-fallbacks.ts` / `registry.ts#fallbackInputSchema`.
- **Problem**: the provider schema for `get_events` contains only
  `cursor, days, eventId, from_day, limit, mode, to_day, year_index, zone_id` — no `action`, no `view`.
  Any call passing `action` fails dispatch validation before the handler runs.
- **Probe**: `get_events {action:'summary'}` → `VALIDATION_ERROR` "must NOT have additional properties";
  `get_events {}` → `OK`; `get_events_summary` → `OK`.
- **Fix**: add `action` (and `view`) to `TOOL_ARG_KEYS_BY_NAME` for `get_events` in
  `src/farmbench/tools/input-schema-fallbacks.ts`, or hand-write the closed schema on the entry (as
  `respond_to_incident` does). Also add `eventId`/`includeDeclaredTrigger` to `get_extreme_outlook`'s
  provider schema for the same reason.

## F5 [Medium] Compound readers take the first active event's factor, not the maximum

- **Where**: `src/farmbench/engine/events.ts#compoundLossFactor` (line 1428);
  `src/farmbench/engine/observe-views.ts#projectExternalities` (line 3099);
  `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` (line 703).
- **Problem**: all three use `.find(...)` over active events. If an older active event carries a lower
  factor and a newer overlapping event carries a higher one, the settlement and the observation use the
  older value.
- **Fix**: replace the `.find` with a max fold, e.g.:
  ```ts
  const compoundFactor = Math.min(2, Math.max(1,
    ...state.events
      .filter((e) => e.compoundFactor !== undefined && e.startTick <= tick && tick < e.expiresAtTick)
      .map((e) => e.compoundFactor!)));
  ```
  in `compoundLossFactor`, and the equivalent fold in `projectExternalities` and
  `advanceIncidentsNight`.

## F6 [Medium] `replant_field` charges 3,200c and reports `contained: true` when no field has a failed stand

- **Where**: `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect` (line 220, returns
  `state` unchanged when no `stage === 'failed'` field); `respondToIncident` (line ~543, marks contained
  purely from `actions.length`).
- **Problem**: the action succeeds and the incident's containment loss relief is credited even though
  no field was replanted. `order_seed` even mints seed for the default `corn` when no field is failed
  (line 200–203).
- **Probe**: no crop planted; `replant_field` → `OK {contained:true, responseScore:0.6}`, field
  `cropStand` stayed `none`, seed lot `seed-replant-0-13-corn` was never consumed.
- **Fix**:
  - Before charging in `respondToIncident`, validate the precondition for `replant_squeeze`/`replant_field`
    and return `{ ok: false, code: 'NO_FAILED_STAND' }` (a code already used in
    `water-operations.ts#replantFieldWorkOrderAlias`) when no failed stand exists.
  - In `order_seed`, do not mint a default `corn` seed when no field has a failed stand; return
    `NO_FAILED_STAND` instead.
  - Add a regression test asserting action-count containment is not granted when the effect no-ops.

## F7 [Medium] `respond_to_incident` reports a deadline computed from "now", not from the incident's opening

- **Where**: `src/farmbench/engine/emergency-response.ts#respondToIncident` line 601
  (`deadlineDay: clock.day + profile.deadlineDays`), plus `openIncident` line 463 (same shape) and
  `incidentAlerts` (~line 800) which correctly derives `openedDay + deadlineDays`.
- **Problem**: three different deadline values for one incident. Probe: incident opened day 3
  (`deadlineDays = 3`, `deadlineTick = 23`), answered day 13 → `respond_to_incident` returned
  `deadlineDay: 16`; `get_incident_status` alert showed day 6.
- **Fix**: store the absolute deadline at open (`openedYearIndex * 365 + openedDay + profile.deadlineDays`)
  or derive it the same way `incidentAlerts` does, and return that value (year + day) from
  `respondToIncident` and `openIncident`.

## F8 [Medium] `eventLossCents` never receives `rawSeverity`

- **Where**: `src/farmbench/engine/events-breadth.ts#eventLossCents` (line 128) and `eventMagnitude`
  (line 78); callers `src/farmbench/engine/events.ts` (~line 937) and
  `src/farmbench/engine/non-crop-insurance.ts` (~line 751).
- **Problem**: `EVENT_MAGNITUDES` band interpolation only runs when `rawSeverity` is supplied. Both
  callers pass only `severity`, so campaign step severities (0.75/0.8/0.65/0.7) collapse to the band
  midpoint. The non-crop insurance caller also omits `compoundFactor`.
- **Fix**: add `readonly rawSeverity?: number` to the `eventLossCents` input and pass it through to
  `eventMagnitude(eventId, severity, rawSeverity)`. Update both callers:
  - `events.ts` fire loss: add `rawSeverity: event.rawSeverity`;
  - `non-crop-insurance.ts`: add `rawSeverity: event.rawSeverity, compoundFactor: event.compoundFactor`.

## F9 [Low] Dead replant work-order seam

- **Where**: `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion` (line 890) and
  `#replantFieldWorkOrderAlias` (line 907).
- **Problem**: no caller in `src/`; the `NO_FAILED_STAND` code is emitted nowhere else. The only live
  replant path is the incident playbook.
- **Fix**: either wire `applyReplantFieldCompletion` into the harvest/terminate order completion path
  (and expose a field-scoped replant verb), or delete both symbols.

## F10 [Low] `eventSeverityMagnitude` clamps at 1, so high-severity storms never feel compounding

- **Where**: `src/farmbench/engine/events.ts#eventSeverityMagnitude` (line ~443).
- **Problem**: `Math.min(1, severityMagnitude * compoundFactor)`. A `high` event already has
  `severityMagnitude = 1`, so the factor is discarded. Structure damage and machine storm damage
  (which read this helper) are unaffected by compounding for high-severity steps.
- **Fix**: apply the factor to the damage scaling after the severity clamp (e.g. return an unbounded
  multiplier ≤ 2 and bound where consumed), or weight the mid bands so amplification is visible for
  `medium` and add a separate compound multiplier to
  `applyStructureWeatherDamage`/`applyMachineStormDamage`.

## F11 [Low] `get_disaster_campaign` surface issues

- **Where**: `src/farmbench/tools/registry/events.ts` `get_disaster_campaign` (order 5.06).
- **Problems / fixes**:
  - Accepts and ignores `campaignId` (declared in the provider schema). Either preview the named
    campaign's schedule for a supplied `startDay`, or remove `campaignId` from the schema.
  - Reports `active: true` forever after the last step ends. Add
    `finished: state.clock.day > lastStep.endDay` and/or return `active: false` once elapsed.
  - Inactive response omits `retainerCents` and `enablingTool` (F2 fix).
  - The generated provider schema is the generic union (`mode`, `zone_id`, `yearIndex`, …). Give it a
    hand-written closed schema with `campaignId` and `startDay`.
  - Same for `arm_disaster_campaign`: its provider schema is a ~40-key generic soup (including
    `payForSandbags`, `cullRate`, `rateLbPerAc`) — hand-write a closed schema with `campaignId`,
    `eventId`, `startDay`.

## F12 [Low] Three different definitions of "active hazard count"

- **Where**: `src/farmbench/engine/events.ts#activeHazardCount` (tick-active events, de-duplicated
  campaign steps); `src/farmbench/engine/observe-views.ts#projectExternalities` (active events plus
  non-contained incidents); `get_disaster_campaign` (active steps + tick events).
- **Problem**: the same term means three different numbers across three surfaces, which is
  confusing for an agent trying to reason about compounding.
- **Fix**: expose one helper (e.g. `activeHazardCount(state, activeSteps, campaignId)` from
  `events.ts`) and use it in `projectExternalities`.

---

## What is working (no fix required)

- `COMPOUND_DISASTER_CAMPAIGNS`, `compoundDisasterSchedule`, `activeCompoundDisasters` exist and are
  re-exported through `weather.ts`.
- `compoundEventFactor` arithmetic (1 + 0.25 per extra hazard, cap 2) matches `lat.md`.
- `eventMagnitude` band interpolation (with supplied raw severity) and ceiling work.
- Campaign steps are converted into real `EventState` rows with `campaignId`/`rawSeverity`, notices,
  auto-opened incidents, grid outage and storm damage.
- `respond_to_incident` charges once-keyed ledger postings and applies real flood asset protection and
  replant stand reset (when a failed stand exists).
- `get_observation.weather.stormOutlook` publishes the armed campaign's upcoming steps.

---

## Implementation status (2026-12-30)

All findings are implemented at the root cause. Targeted regression coverage lives in
`tests/unit/engine/compound-disaster-implementation.test.ts` (11 passing tests); affected
pre-existing tests were updated only where the previous expectation contradicted the fix.

| Finding | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F1 past `startDay` charges retainer | High | Implemented and verified | `src/farmbench/engine/events.ts#armDisasterCampaign` (`CAMPAIGN_START_IN_PAST`); `src/farmbench/tools/registry/events.ts` `arm_disaster_campaign` guard + error mapping | `bun test tests/unit/engine/compound-disaster-implementation.test.ts` — past day 3 / startDay 1 rejected, cash unchanged |
| F2 no default campaign / wrong seeded driver | High | Implemented and verified | `src/farmbench/runner/lifecycle-drivers.ts#environmentalEventDriverState`; `src/farmbench/runner/scenario-library.ts`; `lat.md/events-markets.md`; `get_disaster_campaign` inactive response | Test asserts `compound_disaster_year` arms `wind_hail_flood_replant`; campaign read exposes `retainerCents` + `enablingTool` |
| F3 `wind_hail_flood_replant` never compounds | High | Implemented and verified | `src/farmbench/engine/weather-compound-disasters.ts` overlapping step durations; `src/farmbench/engine/events.ts#createEventSystem` counts calendar-active campaign steps | Test drives the event system across days 90–92 and asserts `compoundFactor > 1` and a `COMPOUND_EVENT_FACTOR` notice |
| F4 `get_events action/view` rejected | Medium | Implemented and verified | `src/farmbench/tools/registry/events.ts` closed `get_events` and `get_extreme_outlook` schemas; `src/farmbench/tools/input-schema-fallbacks.ts` handler arg surfaces | Test validates `get_events {action:'summary'}`, `{view:'chains'}`, `get_extreme_outlook {eventId, includeDeclaredTrigger}` |
| F5 first active compound factor wins | Medium | Implemented and verified | `src/farmbench/engine/events.ts#compoundLossFactor`; `src/farmbench/engine/observe-views.ts#projectExternalities`; `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` max folds | Test with active factors 1.25 and 1.5 asserts `compoundLossFactor === 1.5` |
| F6 replant no-op still contained/charged | Medium | Implemented and verified | `src/farmbench/engine/emergency-response.ts` `NO_FAILED_STAND` precondition, target-field helper, `order_seed` no default corn | Test asserts `NO_FAILED_STAND` with no failed stand, no posting, and selection of the second failed field via `assetIds` |
| F7 deadline computed from response time | Medium | Implemented and verified | `src/farmbench/engine/emergency-response.ts` `incidentDeadline` used by `openIncident` / `respondToIncident` / `incidentAlerts`; returns `deadlineDay` + `deadlineYearIndex` | Test opens day 3 (deadline 6) and responds day 13 -> still day 6 |
| F8 loss ignores raw severity | Medium | Implemented and verified | `src/farmbench/engine/events-breadth.ts#eventLossCents` rawSeverity input; `src/farmbench/engine/events.ts` fire caller; `src/farmbench/engine/non-crop-insurance.ts` caller | Test asserts raw-severity interpolation and compound amplification change loss cents |
| F9 dead replant work-order seam | Low | Implemented and verified | `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion` / `#replantFieldWorkOrderAlias` now charged and wired to `manage_water_ops action:replant` | Test invokes `manage_water_ops {action:'replant'}` on a failed stand with seed and asserts planted + cash debit |
| F10 severity magnitude clamps compounding at 1 | Low | Implemented and verified | `src/farmbench/engine/events.ts#eventSeverityMagnitude` (0..2); `src/farmbench/engine/infrastructure-assets.ts` `MAX_COMPOUND_STORM_DAMAGE_PCT` | Test asserts high severity × 1.25 -> 1.25 and × 2 -> 2; existing storm damage tests remain at 40% for severity 1 |
| F11 campaign surface/schema issues | Low | Implemented and verified | `src/farmbench/tools/registry/events.ts` preview/finished/retainer + closed schemas for `get_disaster_campaign` and `arm_disaster_campaign` | Test asserts inactive retainer/enabling tool, named preview schedule, finished flag, and both tool schemas validate |
| F12 three active-hazard definitions | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts#projectExternalities` uses `events.ts#activeHazardCount` with campaign active steps | Covered by campaign observation and compound-factor surfaces; shared helper removes duplicate count semantics |
| Orientation gaps | Low | Implemented and verified | `src/farmbench/tools/registry/advanced-systems.ts` `get_climate` publishes `disasterCampaign`; `src/farmbench/engine/observe-views.ts` publishes a campaign alert | Test validates `get_climate`; alert is emitted from the same campaign state |
