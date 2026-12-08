# Verification — yard-runoff ditch-contamination farmer

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed**.

## What was verified (source-verified)

- `yardRunoffRouting` computes risk from rain and nutrient load and is gated by
  `yardRunoffTowardDitch`/`contained` (`tile-drainage.ts:686-708`).
- `drainageNightEffects` feeds it (`tile-drainage.ts:748-782`).
- The only live caller passes no containment: `scheduler/index.ts:2100-2106` →
  `automation.ts:284-313` (defaults at `:312-313`).
- No tool or persisted state sets `DrainageContainmentInput` (grep of
  `yardRunoffTowardDitch`, `useRunoffAuthority`, `containment`).
- The routed result only appends a notice (`automation.ts:321,373-390`); `contaminationRisk`
  has no consumer.
- Community runoff complaints arise only from field erosion or `manure_runoff` violations
  (`community.ts:1026-1037`); yard routing writes neither.
- Waterway conveyance/sediment helpers are live for field erosion (`agronomy.ts:1462`,
  `observability.ts:2437`).

## What was NOT verified

- No 365-day run, no seed-42 replay, no dispatcher probe. The impossibility of a yard-runoff
  cost is a source-arithmetic result (containment defaults true at the only caller), not a
  runtime measurement.
- No catalog inspection of ditch geometry was performed; the lens is judged on code wiring.

## Key queries used

- `grep "yardRunoffRouting|waterwayConveyanceShare|waterwaySedimentLossKgHa|drainageNightEffects|advanceDrainageNight|DrainageContainmentInput|containment" src/farmbench/engine/tile-drainage.ts`
- `grep "advanceDrainageNight|DrainageContainmentInput|containment|yardRunoff|drainageNightEffects" src/farmbench/engine/automation.ts`
- `grep "runNightAutomations" src/farmbench`
- `grep "useRunoffAuthority|yardRunoffTowardDitch" src/farmbench`
- `grep "manure_runoff|yard_runoff|YARD_RUNOFF_TO_DITCH|routedToDitch" src/farmbench`

## Evidence summary

All findings are source-verified with file:line. The yard-runoff profit stage is provably
zero in current code (no containment input, no priced consequence), but a full-season NAV
counterfactual was not run.

## Enhancement pass

Re-verified against current source (no runtime, no bun test, no lat CLI; runtime not re-probed):

- **Re-verified:** F78-1 (`scheduler/index.ts:2100-2106`, `automation.ts:284-318`), F78-2
  (`automation.ts:321,373-390`, `community.ts:1017-1037`), F78-3 (`observe-views.ts:448,556,716-726,2491`),
  F78-4 (`automation.ts:297-304`), F78-5 (`tile-drainage.ts:361-365,618-658,686-708`,
  `agronomy.ts:1462`, `observability.ts:2437`).
- **Corrected:** F78-5 was labelled "Low/Medium"; re-graded Medium so the severity and the header
  counts are definite (0 Low).
- **New:** NEW-01, `advanceDrainageNight` uses `dailyWeather(seed, day)` with the default
  `'normal'` regime (`automation.ts:291`, `weather.ts:369-373`) instead of the regime-aware
  `weatherForStateRead` used elsewhere.
- **Could not be verified:** a fixed-seed wet-year NAV counterfactual (runtime not re-probed).

Queries used: `useRunoffAuthority|yardRunoffTowardDitch|DrainageContainmentInput`;
`waterwaySedimentLossForField|waterwayConveyanceShare`; `yardRunoff|drainageRetentionReadout|
EnvironmentalDerivedReadout` in `observe-views.ts`; reads of `automation.ts:270-399`,
`tile-drainage.ts:340-479,590-788`, `scheduler/index.ts:2070-2119`, `community.ts:1010-1049`,
`weather.ts:355-414`.

Evidence classes: 6 source-verified findings (5 original + 1 new); 0 runtime-probed. Summary:
confirmed 4, corrected 1, invalidated 0, new 1.
