# Stage 4 — Growth and recovery

**Persona:** grass renter.
**Evidence parameters:** seed `3` (declared, not executed), ruleset `realism_v1`,
opening `standard`, horizon 365 days / 1,460 ticks.
**Evidence classes used:** source-verified; no runtime probe.

## Scope

Distinguish whole-field pasture intake/regrowth from paddock
`restPaddockGrowth`; verify `rotate_pasture` rests the vacated paddock, parasite
load decays, degraded ceilings recover, and no public `rest_paddock` action is
invented. Also confirm the current owner of `manureHandlingEconomics`.

## Tool surface and schema

This stage is driven by Night systems rather than a dedicated action. The public
verbs that initiate a rest/growth cycle are `rotate_pasture` (order 81.6),
`graze_paddock` (81.8), `fence_check` (81.5) and `heat_paddock_water` (81.9) from
`src/farmbench/tools/registry/housing.ts#housingToolEntries`, all phase `M/A/E`,
domain `livestock`. There is no `rest_paddock` tool or `manage_pasture`
`action=rest`: a search over `src/farmbench/tools` found only the deprecated
engine alias `grazing.ts#restPaddock` (line 381), which is used internally by
`registry/housing.ts#restHousingPaddock` (202–233) and by `intercropping.ts#…`
cover-grazing (238) — not exposed as an agent action. **Source-verified.**

## Trace

| Gate | Evidence | Class | Result |
| --- | --- | --- | --- |
| Exposed | Rest is reachable only through the registered rotation/graze verbs and Night, not an invented action | source-verified | Pass |
| Reachable | `advancePaddocksNight` is guarded by `night && paddocks !== undefined`; an opening without paddocks needs `establish_paddock` first | source-verified | Pass |
| Executed | `src/farmbench/engine/livestock.ts#updateLivestock` calls `advancePaddocksNight` on Night (450–461) with seeded rain and `occupiedPaddockIds` from `herd.paddockId`; whole-field pasture regrows on Night via `pastureGrowthKgHa` (469–485) | source-verified | Pass |
| Effective | Each unoccupied paddock gains one rest day, regrows toward a recovered ceiling in season, decays parasites; `recoverForageCeilingKgHa` lifts a degraded ceiling by 2% of the remaining deficit per extra rest day; `decayParasiteLoad` applies 0.95/day toward the 0.01 floor | source-verified | Pass |
| Observable / recoverable | `observe-views.ts#paddockCleanReadout` publishes `restDays`, `restDaysRequired`, `residualBand`, `parasiteLoadFloor`, `daysToClean`, `rotation.code` and `enablingTool`; the vacated-paddock rest is visible after `rotate_pasture` | source-verified | Pass |
| Settled / durable | Rest and regrowth mutate `state.paddocks` and `state.fields.forageKgHa`; no cash posts; `validatePaddockState` bounds forage/ceiling/rest/parasite on write | source-verified | Pass |
| Repeatable / economical | A 21-day rest is attainable in ≥2 cycles inside the season (growth season days 1–245); drought withers regrowth to 0.1× via `droughtForageFactor` | source-verified | Pass |

## Evidence matrix

| Material claim | Exact source symbol | Class |
| --- | --- | --- |
| Nightly rest clock and ceiling recovery | `engine/grazing.ts#advancePaddocksNight` 388–455, `#recoverForageCeilingKgHa` 84–97, `#CEILING_RECOVERY_PER_REST_DAY` 76 | source-verified |
| Parasite decay constant and helper | `engine/grazing.ts#PARASITE_DECAY_PER_REST_DAY` 101 (0.95), `#decayParasiteLoad` 115–127, `#PARASITE_LOAD_FLOOR` 107 | source-verified |
| Rest/regrowth helper used by rotation and cover grazing | `engine/grazing.ts#restPaddockGrowth` 335–378; `registry/housing.ts#restHousingPaddock` 202; `engine/intercropping.ts:238` | source-verified |
| Live Night caller | `engine/livestock.ts#updateLivestock` 450–461 (`advancePaddocksNight`) and 469–485 (`pastureGrowthKgHa`) | source-verified |
| Whole-field vs paddock growth separation | `engine/housing-grazing.ts#pastureGrowthKgHa` 55–72; `engine/grazing.ts#paddockGrowthKgHa` 186–209 | source-verified |
| Residual and rest thresholds | `engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED` 68 (21), `#RESIDUAL_MIN_CM` 70 (8), `#RESIDUAL_AFTER_GRAZE_CM` 72 (10) | source-verified |
| Manure economics owner (current) | `engine/grazing.ts#manureHandlingEconomics` 817–884; live caller `tools/livestock/registry-livestock.ts:3169` | source-verified |

`manureHandlingEconomics` is confirmed to be owned by **`engine/grazing.ts`**,
not `housing-grazing.ts`. Its own doc comment states it is "pure and unposted"
(810–816): it prices handling/equipment/haul and frozen/setback blocks for the
existing pen-manure path but books no cash and changes no scored state, so it is
an advisory readout, not a settlement authority. No finding is raised for that
seam, which is outside the leased-grass loop.

No findings unique to this stage. Growth, recovery and parasite decay are live
and consistent with `lat.md/livestock-systems.md#Housing and grazing`.
