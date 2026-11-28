# Stage 6 — Default fallback

Is `DEFAULT_CAPACITY_RESOURCES` a fallback rather than a value frozen into the session that overrides live state?

## Intent (docs)

`lat.md/scheduler.md#Capacity`: "(crew 2, machines 1, trucks 1) is a floor/fallback, never a phantom slot"; `lat.md/scheduler.md#Crew capacity caveat`: "is the floor".

## Source-verified

- `capacity.ts#DEFAULT_CAPACITY_RESOURCES:66-70` = `{crew:2, machines:1, trucks:1}`; `:227` sets `crew = 1 + employed` and never reads `base.crew`, so the published `crew:2` default is inert for any state-backed call. **[source-verified]**
- `:228-230` keeps `base.effectiveCrewHoursFactor` when supplied instead of the derived onboarding factor; `:237-239` keeps `base.ownerCapacityMultiplier` when supplied instead of the injury-derived multiplier. `runner/dispatcher.ts#createSession:369,425` stores the caller-supplied base for the session. **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

```
node ... -e "const st={...,extendedSystems:{}}; console.log(capacityResourcesForState(st,{crew:2,machines:4,trucks:1,ownerCapacityMultiplier:1,effectiveCrewHoursFactor:1}));"
→ {crew:1, machines:1, trucks:0, ownerCapacityMultiplier:1, effectiveCrewHoursFactor:1}
```
With an injured owner the derived multiplier is 0, but the supplied base forces it to 1; crew stays 1 despite `base.crew:2`. **[source-verified]**

## Verdict

**Mixed.** Machines/trucks are correctly state-derived (F1 fixed); multipliers (F2, Medium) and `base.crew` (F3, Low) are not. The lat.md prose still calls the default a "floor", which is stale after the fix.
