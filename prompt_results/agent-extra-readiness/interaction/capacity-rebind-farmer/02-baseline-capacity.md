# Stage 2 — Baseline capacity

Does `capacityResourcesForState` derive resources from live state rather than a constant?

## Intent (docs)

`lat.md/scheduler.md#...`: "derives crew as `1 + employed hands`, machines from the delivered, serviceable fleet, trucks strictly from serviceable units".

## Source-verified

- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:195-244`: `crew = 1 + employed` (`:227`), `effectiveCrewHoursFactor` derived from onboarding (`:203-210`, `:228-230`), `machines` from serviceable fleet (`:211-219`, `:231-232`), `trucks` from serviceable truck units (`:220-223`, `:236`), `ownerCapacityMultiplier` from `state.extendedSystems?.ownerInjury` (`:237-239`). **[source-verified]**
- Live callers: `scheduler/index.ts:620,1854`, `dispatcher.ts:392,1421`, `observe-views.ts:1352,3134`, `herd-work.ts:114`, `animal-care` tools. **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

```
node ... -e "import {capacityResourcesForState} from '.../capacity.ts';
const st={labour:{workers:[]},machinery:{machines:[{id:'t1',equipmentId:'row_crop_tractor_150',condition:100}]},clock:{day:100,yearIndex:0,phase:'morning'},extendedSystems:{}};
console.log(capacityResourcesForState(st,{crew:2,machines:4,trucks:1}));"
→ {crew:1, machines:1, trucks:0, effectiveCrewHoursFactor:1, ownerCapacityMultiplier:0}
```
The raised base of 4 machines does **not** mask the single owned machine: the frozen-default seam is closed. **[committed-artifact d65e9624]**
