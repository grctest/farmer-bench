# Findings and fixes

Counts: **High 2 · Medium 4 · Low 2** (original). After the enhancement pass: High 2 · Medium 5 · Low 2 (NEW-01 added).

## High

### F-H1 — Drought authority is split between event and regime

- Where: [[src/farmbench/engine/events.ts#droughtActiveForState]] (event OR regime) vs [[src/farmbench/engine/water-rights.ts#droughtSeverityForState]] (event only, returns 0 otherwise)
- What: the livestock tick and pasture withering treat a `drought` climate regime as drought, but the severity readout is 0 without a `drought` event. Regime-only drought therefore scales pasture and water demand while pond curtailment, well-capacity discount and apiary desiccation see no drought at all.
- Fix: derive severity from the regime when no event is active, and publish one `DroughtStatus { active, severity, source }`.
- Re-verified: `events.ts:474-482` (event OR regime) vs `water-rights.ts:307-316` (event only) (source-verified).

### F-H2 — Forage disaster aid is event-only

- Where: [[src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS]], [[src/farmbench/engine/disaster-aid.ts#disasterEventActiveOnDay]], [[src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid]]
- What: eligibility requires a `drought` row in `state.events`. A regime-only drought (which the tick treats as drought) is refused even though pasture withered and water demand rose.
- Fix: accept regime-derived drought, or persist a declared drought event when the regime is drought so aid and effects share one record.
- Re-verified: `disaster-aid.ts:121-153` searches `state.events` only (source-verified).

## Medium

### F-M1 — `get_herd_status` droughtForageFactor is regime-only

- Where: [[src/farmbench/tools/registry/foundation.ts]] (`droughtForageFactor(state.climate?.regime?.kind === 'drought')`)
- What: a declared `drought` event in a neutral regime shows factor 1 while paddocks actually grow at 0.1.
- Fix: call `droughtForageFactor(droughtActiveForState(state, clock))`.
- Re-verified: `tools/registry/foundation.ts:644-646` still uses `state.climate?.regime?.kind === 'drought'`; the observation herd block already uses `droughtActiveForState` (`observe-views.ts:2671-2672`) (source-verified).

### F-M2 — Stock-water shortage notice ignores the 1.5x multiplier

- Where: [[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]] (`herdHasTickReserves`)
- What: `waterNeedL` uses `daily_water_l_per_head` without `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER`, while `herdSufficiency` applies it. The notice fires late relative to real sufficiency loss.
- Fix: share one `waterNeedPerHeadFor(species, drought)` between the notice and sufficiency.
- Re-verified: `livestock-tick.ts:401-416` (no drought term) vs `livestock-tick-helpers.ts:329-331` (multiplier applied) (source-verified). The unmultiplied need also gates `otherCarePenalty` at `livestock-tick.ts:574-581`, so the effect is not notice-only.

### F-M3 — Reserve/cover readout ignores drought

- Where: [[src/farmbench/tools/registry/foundation.ts]] `reserveQualityReport({ dailyWaterL: animal.daily_water_l_per_head, ... })`
- What: `waterDaysRemaining` and the "water under one day" alert understate need during drought.
- Fix: pass the drought-multiplied daily water need.
- Re-verified: `tools/registry/foundation.ts:334-343` passes `animal.daily_water_l_per_head`; `livestock-reserves.ts:297-330` has no drought parameter (source-verified).

### F-M4 — `DROUGHT_FORAGE_FACTOR` contradicts its documentation

- Where: [[src/farmbench/engine/grazing.ts#DROUGHT_FORAGE_FACTOR]]
- What: the constant is 0.1 while the comment and design prose say drought means "zero supply". Pasture still regrows 10%.
- Fix: set it to 0 or document the 10% residual consistently and add a pasture-failure flag.
- Re-verified: `grazing.ts:129-135` - comment says "zero supply", constant is 0.1 (source-verified).

## Low

### F-L1 — Ended events drop out of aid status while the notice window is open

- Where: [[src/farmbench/engine/disaster-aid.ts#disasterAidStatus]]
- What: filters on `disasterEventActiveOnDay(..., state.clock.day)`, so an ended event still claimable within 30 days is not listed.
- Fix: list events whose loss day is within the notice window.
- Re-verified: `disaster-aid.ts:265-271` drops non-active events before building rows (source-verified).

### F-L2 — Event lookup uses the current year, not the loss year

- Where: [[src/farmbench/engine/disaster-aid.ts]] `eventCoversLossDay`
- What: `eventCoversLossDay(..., yearIndex)` is called with `state.clock.yearIndex`, so a filing after a year rollover fails to link to a prior-year loss.
- Fix: derive the year index from the loss day/clock ticks.
- Re-verified: `disaster-aid.ts:147-153` passes `state.clock.yearIndex`; `:121-130` filters events by that year (source-verified).
- **Improved fix:** also fix the tick arithmetic in `eventCoversLossDay` (`disaster-aid.ts:137-143`): `state.clock.ticks - (state.clock.day - day) * PHASES_PER_DAY` assumes the loss day is in the current year. After a rollover the day difference is wrong even if the year index is passed correctly. Derive the loss tick from `(yearIndex, day)` on the calendar, not from a day delta. Regression: a loss on day 360 filed on day 5 of the next year still links; a same-year loss is unchanged.

## New findings (enhancement pass)

### NEW-01 [Medium] `get_disaster_aid_status` is documented as pre-filing but requires a complete filing

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/disaster-aid.ts:265-278` (`disasterAidStatus`); tool wrapper `src/farmbench/tools/registry/quotes.ts:893-925`.
- **What:** the tool description says "Pre-filing disaster-aid status: active eligible events, existing filing, required documents ... notice deadline", but `disasterAidStatus` returns an event row only when a filing already exists **and** every required document is already filed (`filing === undefined || requiredDocuments.some(...) -> []`). An eligible event with no filing (exactly the state where the 30-day notice clock matters) is invisible, so the agent cannot see the deadline or required documents before acting.
- **Why it matters:** the notice window (`DISASTER_AID_NOTICE_DAYS = 30`) is a hard eligibility gate in `evaluateDisasterAid` (`:374-384`). Hiding it until after filing makes late filing likely, especially combined with F-L1/F-L2.
- **Fix:** build rows for every active eligible event, with `filed: false` / empty documents when no filing exists, and compute `daysToNoticeDeadline` from the event's loss day when no filing is present. Keep `claimed`/prior-recovery fields for filed rows.
- **Positive regression scenario:** during an active drought with no filing, `get_disaster_aid_status` lists the event with its deadline, required documents and pool; after filing, the same row shows the filing.
- **Negative regression scenario:** events outside `FORAGE_DISASTER_EVENTS` or not covering the day stay hidden; no payout changes.

## Enhancement pass summary

| ID | Original severity | Disposition | Enhanced severity |
|---|---|---|---|
| F-H1 | High | Confirmed | High |
| F-H2 | High | Confirmed | High |
| F-M1 | Medium | Confirmed | Medium |
| F-M2 | Medium | Confirmed (scope widened: also gates care penalty) | Medium |
| F-M3 | Medium | Confirmed | Medium |
| F-M4 | Medium | Confirmed | Medium |
| F-L1 | Low | Confirmed | Low |
| F-L2 | Low | Confirmed (fix improved: tick arithmetic also year-blind) | Low |
| NEW-01 | - | New (pre-filing status requires a filing) | Medium |

Counts: confirmed 8, corrected 0, invalidated 0, new 1. Runtime not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-H1 | High | OPEN | `events.ts:474-482` (event OR regime) still disagrees with `water-rights.ts:307-316` (event only). |
| F-H2 | High | OPEN | `disaster-aid.ts:127-158` still requires a `drought` row in `state.events`; regime-only drought remains ineligible. |
| F-M1 | Medium | OPEN | `tools/registry/foundation.ts:673-674` still computes `droughtForageFactor` from the regime only. |
| F-M2 | Medium | OPEN | `livestock-tick.ts:401-416` still uses unmultiplied `daily_water_l_per_head`; `herdSufficiency` applies the 1.5x multiplier. |
| F-M3 | Medium | OPEN | `foundation.ts:370,422` still pass unmultiplied `daily_water_l_per_head` into the reserve report. |
| F-M4 | Medium | OPEN | `grazing.ts:129-130` comment says "zero supply" while `DROUGHT_FORAGE_FACTOR = 0.1`. |
| F-L1 | Low | OPEN | `disaster-aid.ts:271-277` still drops events that ended while the 30-day notice window is open. |
| F-L2 | Low | DUPLICATE `prompt_results/testing-readiness/backdated-event-ordering-probe#DA-4` | `eventCoversLossDay` is still keyed on `state.clock.yearIndex` (`disaster-aid.ts:127-158`); DA-4 owns the year-boundary filing fix. |
| NEW-01 | Medium | DUPLICATE `prompt_results/entity-readiness/programs/feed-disaster-aid#FD-03` | Status rows still require an existing complete filing (`disaster-aid.ts:278-284`); FD-03 is the canonical pre-filing status finding. |
<!-- closure-pass:end -->
