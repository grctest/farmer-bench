# Stage 4 - Growth window

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Engine: `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`
(807-1095), driven by the standard `aquaculture` tick system
(`src/farmbench/engine/systems.ts:118-127`, listed unconditionally in
`standardSystemNames`, `systems.ts:138-160`).

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | `advance_aquaculture_night` is a separate read-only preview tool (`phase '*'`, `readOnly: true`) that returns projected growth and never mutates state | `crop-animal-expansion.ts:808-836` | source-verified |
| Executed | Pass | the canonical advance is the `aquaculture` system inside `runTick`, not the preview tool; `advanceAquacultureNight` returns state unchanged unless `clock.phase === 'night'` and a pond is stocked | `systems.ts:118-127`; `animal-enterprises.ts:812-818` | source-verified |
| No double advance | Pass | the preview tool does not call the engine mutator, so invoking it during Night cannot double-advance a live session | `crop-animal-expansion.ts:817-835` | source-verified |
| Effective | Pass | growth: +1 day per Night at health >= 50 (or +0.5 on `under` ration), capped at `FISH_GROWTH_DAYS = 120`; maturity stamps are written once | `animal-enterprises.ts:55,919-929` | source-verified |
| Effective | Pass | survival: mortality `0.005 x (1 + stress)` where stress is health deficit, hot-dry weather, water shortage and disease; survival floored at 40% and fingerlings decremented by integer deaths | `animal-enterprises.ts:138,898-918` | source-verified |
| Effective | Pass | water: pond demand `2,000 L/acre/day`; supply shared across stocked ponds from wells/rights or an unmetered catchment curtailed by drought; shortage lowers growth and health | `animal-enterprises.ts:139,849-882,445-470` | source-verified |
| Effective | Pass | health: +3 when cared within 3 days, -2 otherwise, -3 on over-ration, minus resource and disease stress, clamped 30..100 | `animal-enterprises.ts:869-897` | source-verified |
| Effective | Pass | oxygen and disease: recomputed each Night from heat/rain/density and from per-pond illness plus shared water; paid aeration/treatment earlier that day suppress the recompute | `animal-enterprises.ts:930-968` | source-verified |
| Effective | Pass | structures wear: 2..10 condition points per stocked Night by health and shortage; the same structures[] bucket is priced into NAV and repaired by `repairFishPond` | `animal-enterprises.ts:983-1011` | source-verified |
| Settled | Pass | mortality disposal posts `losses` debit / `cash` credit at 5 cents per dead fish, once per Night | `animal-enterprises.ts:116,1013-1027` | source-verified |
| Observable | Pass | season open/close, water shortage, oxygen, disease, mortality/mass mortality, harvest-ready, health alert and care-due notices are appended | `animal-enterprises.ts:835-843,1029-1079` | source-verified |
| Durable | Pass | year-boundary arithmetic is absolute (`yearIndex * 365 + day`), growth days persist across the boundary, and the season gate allows a carry-over harvest in early days of the next year | `animal-enterprises.ts:375-425,433-443` | source-verified |
| Required action | Pass | the cycle stays viable without daily action for short gaps (health floor 30, survival floor 40), but growth stops below health 50 and harvest grade falls with health; care every <= 3 days is the maintained path | `animal-enterprises.ts:887-923` | source-verified |
| Repeatable | Pass | a 120-day grow-out fits inside the 271-day season (days 60-330); after harvest the pond can be restocked and grown again within the same year | `animal-enterprises.ts:1202-1281`; `lifecycle-chains.ts:318-322` | source-verified arithmetic |

## Notes

- With no stocked pond or no aquaculture seam the Night pass returns the
  same state object, so pond-free runs are unaffected.
- The mass-mortality stamp (`worstNightDeaths*`) is written but no source
  reader consumes it (AQ-04).
- No Night was executed; all behavior is read from source.
