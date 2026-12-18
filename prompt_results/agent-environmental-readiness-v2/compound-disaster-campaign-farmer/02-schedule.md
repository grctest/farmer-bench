# Stage 2 - Schedule

Lens: is the wind->hail->flood->replant-squeeze campaign actually scheduled and
active on the seeded year, at a price the agent can reason about? Evidence
**source-verified**; no runtime probe.

## What works

- `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS`
  (lines ~37-197) catalogues five named campaigns (`derecho_recovery`,
  `wet_spring_chain`, `hail_replant_squeeze`, `wind_hail_flood_replant`,
  `wind_derecho_chain`) with ordered steps carrying `kind`, `offsetDays`,
  `durationDays`, `severity` and optional notes. `weather.ts` re-exports them
  (`weather.ts` line ~2195).
- `#compoundDisasterSchedule` (lines ~205-235) expands steps to absolute
  start/end days, clamps severity to 0..1 and sorts by start day then kind;
  `#activeCompoundDisasters` filters by day.
- `events.ts#armDisasterCampaign` (lines ~687-735) validates the campaign id,
  refuses an exact duplicate, checks cash and posts the retainer through the
  ledger; `#startDisasterCampaign` (lines ~665-679) is the free scenario-driver
  variant (used by `lifecycle-drivers.ts#environmentalEventDriverState` lines
  ~839-864 for the `compound_disaster_year` driver, and by the
  `compound-disaster-year` scenario in `scenario-library.ts` lines ~174-181).
- The `arm_disaster_campaign` tool supports both a whole campaign and a single
  catalog event; the `eventId` path rejects a past start day
  (`tools/registry/events.ts` lines ~266-273).

## Re-audit status

- Previous High H1 (arming with a past start day charges and silently skips) -
  **still present**: `armDisasterCampaign` validates only
  `1 <= startDay <= 365` (lines ~695-697) and `createEventSystem` fires only on
  `step.startDay === clock.day` (lines ~874-881); the tool's campaign path has
  no past-day check. The `eventId` path is protected, the campaign path is not.
- Previous Low L2 (flat retainer) - **still present**:
  `DISASTER_CAMPAIGN_ARMING_COST_CENTS = 250_000` for every campaign
  (line ~681).
- New High N1: `createRun({ disasterCampaign })` throws
  `CAMPAIGN_ALREADY_ARMED` because `applyRunConfigToState` persists the campaign
  before `facade.ts#createRun` calls `armDisasterCampaign`
  (`facade.ts` lines ~196-216, `run-config.ts` lines ~282-284 and ~466,
  `events.ts` lines ~698-701; `lat.md/architecture.md` line 29 states
  `createRun` arms "any disaster campaign").
- New Medium N2: schedules are not bounded to day 365. `startDay 365` plus the
  longest offset/duration reaches end day 373; those steps can never fire, and
  the arm tool's `stillRunning` test uses `day` without a year, so it stays true
  in every later year (`tools/registry/events.ts` lines ~305-336).

## Gaps for an agent

- No way to know, at arming time, which steps are already lost or will fall
  beyond the season.
- The retainer is charged before any of this is reported, and the arming result
  carries no next-step or span information.
- The run-config selection is documented but currently unusable (throws).

## Fix

Reject `startDay < clock.day` with `CAMPAIGN_START_IN_PAST` and reject/clamp
schedules ending past day 365; compare absolute days in the still-running
guard; return the resolved span and next unelapsed step from the arming result;
fix the `createRun` double-arm by stripping `activeDisasterCampaign` before
`applyRunConfigToState`; derive the retainer from step count/severity.
