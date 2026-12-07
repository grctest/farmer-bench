# Findings and fixes

Counts: **High 2 · Medium 4 · Low 2**.

## High

### F-H1 — Drought authority is split between event and regime

- Where: [[src/farmbench/engine/events.ts#droughtActiveForState]] (event OR regime) vs [[src/farmbench/engine/water-rights.ts#droughtSeverityForState]] (event only, returns 0 otherwise)
- What: the livestock tick and pasture withering treat a `drought` climate regime as drought, but the severity readout is 0 without a `drought` event. Regime-only drought therefore scales pasture and water demand while pond curtailment, well-capacity discount and apiary desiccation see no drought at all.
- Fix: derive severity from the regime when no event is active, and publish one `DroughtStatus { active, severity, source }`.

### F-H2 — Forage disaster aid is event-only

- Where: [[src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS]], [[src/farmbench/engine/disaster-aid.ts#disasterEventActiveOnDay]], [[src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid]]
- What: eligibility requires a `drought` row in `state.events`. A regime-only drought (which the tick treats as drought) is refused even though pasture withered and water demand rose.
- Fix: accept regime-derived drought, or persist a declared drought event when the regime is drought so aid and effects share one record.

## Medium

### F-M1 — `get_herd_status` droughtForageFactor is regime-only

- Where: [[src/farmbench/tools/registry/foundation.ts]] (`droughtForageFactor(state.climate?.regime?.kind === 'drought')`)
- What: a declared `drought` event in a neutral regime shows factor 1 while paddocks actually grow at 0.1.
- Fix: call `droughtForageFactor(droughtActiveForState(state, clock))`.

### F-M2 — Stock-water shortage notice ignores the 1.5x multiplier

- Where: [[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]] (`herdHasTickReserves`)
- What: `waterNeedL` uses `daily_water_l_per_head` without `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER`, while `herdSufficiency` applies it. The notice fires late relative to real sufficiency loss.
- Fix: share one `waterNeedPerHeadFor(species, drought)` between the notice and sufficiency.

### F-M3 — Reserve/cover readout ignores drought

- Where: [[src/farmbench/tools/registry/foundation.ts]] `reserveQualityReport({ dailyWaterL: animal.daily_water_l_per_head, ... })`
- What: `waterDaysRemaining` and the "water under one day" alert understate need during drought.
- Fix: pass the drought-multiplied daily water need.

### F-M4 — `DROUGHT_FORAGE_FACTOR` contradicts its documentation

- Where: [[src/farmbench/engine/grazing.ts#DROUGHT_FORAGE_FACTOR]]
- What: the constant is 0.1 while the comment and design prose say drought means "zero supply". Pasture still regrows 10%.
- Fix: set it to 0 or document the 10% residual consistently and add a pasture-failure flag.

## Low

### F-L1 — Ended events drop out of aid status while the notice window is open

- Where: [[src/farmbench/engine/disaster-aid.ts#disasterAidStatus]]
- What: filters on `disasterEventActiveOnDay(..., state.clock.day)`, so an ended event still claimable within 30 days is not listed.
- Fix: list events whose loss day is within the notice window.

### F-L2 — Event lookup uses the current year, not the loss year

- Where: [[src/farmbench/engine/disaster-aid.ts]] `eventCoversLossDay`
- What: `eventCoversLossDay(..., yearIndex)` is called with `state.clock.yearIndex`, so a filing after a year rollover fails to link to a prior-year loss.
- Fix: derive the year index from the loss day/clock ticks.
