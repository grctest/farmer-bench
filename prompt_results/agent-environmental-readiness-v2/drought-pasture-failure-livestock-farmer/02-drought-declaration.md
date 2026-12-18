# Stage 2 - Drought declaration

How a drought becomes state, and whether the declaration reaches the herd.

## What works (source-verified)

- `src/farmbench/engine/events.ts#isEventActive` (lines 455-468) gates an event
  on inclusive start / exclusive expiry tick, and
  `#droughtActiveForState` (lines 471-479) resolves drought from the active
  `drought` event OR the climate regime. The climate regime is persisted per
  year and rolled by `createClimateSystem`; the drought regime carries a 0.7
  precipitation multiplier (`src/farmbench/catalog/data/climate/regimes.json`).
- `src/farmbench/engine/livestock.ts#createLivestockSystem` line 403 resolves
  that predicate once per tick and threads it into paddock regrowth (lines
  451-460), field pasture growth (476-481) and herd water sufficiency
  (`livestock-tick.ts` line 1521).
- The catalog `drought` event is armable: `arm_disaster_campaign` with
  `eventId` stages any catalog event on a future day
  (`src/farmbench/tools/registry/events.ts` lines 241-303,
  `events.ts#armCatalogEvent` lines 357-380). That is the deterministic way to
  force a drought on a fixed seed; the annual probability alone is 0.12 for the
  event plus a 0.12-weighted regime draw.
- `EVENT_WATCH`/`EVENT_WARNING` notices are posted with days-to-onset for
  staged events (`events.ts#stagedEventNotices` lines 300-355).

## Gaps for an agent

- **Two drought identities, one dead** (High, new H2). The catalog defines
  `drought` (0.12, 28 ticks) and `severe_drought` (0.1, 40 ticks,
  `src/farmbench/catalog/data/events/events.json`). `lat.md/events-markets.md`
  line 35 and `lat.md/weather.md` line 74 document severe drought as the
  1-in-10 hazard, and `calibrated-weather.ts#CALIBRATED_EXTREMES` lines 346-352
  give it a PDSI trigger and 0.4-0.6 yield-loss band. But every consumer checks
  the literal `'drought'`, so a declared `severe_drought` changes no water
  demand, no pasture, no well capacity and no aid eligibility.
- **The push notice points at the wrong tool** (Low, part of L2):
  `eventEnablingTool` (`events.ts` lines 102-122) takes the first affected
  system, which for drought (`['agronomy','livestock']`) is `scout_field`.
  Nothing points at water demand, `get_herd_status` or aid.
- **Severity is not carried into livestock demand** (Low, carried L1): the
  livestock multiplier is a flat boolean 1.5
  (`livestock-tick-helpers.ts` lines 354-356); `droughtSeverityForState`
  (`water-rights.ts` lines 393-402) is event-only and unused here.
- **The regime and the event are not one authority** (Medium, carried M2):
  agronomy suppresses rain and arms seedling drought kill only for the event
  (`agronomy.ts` lines 1275-1279, 1615), while ET uses event-or-regime (line
  1280); water-rights severity is event-only.

## Verdict

**Declared but partly inert.** The `drought` event is wired into livestock
settlement; the documented `severe_drought` is not wired anywhere.
