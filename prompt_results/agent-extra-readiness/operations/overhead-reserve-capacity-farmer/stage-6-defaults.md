# Stage 6 - Defaults

`src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES` (`capacity.ts:86-90`) = `{ crew: 2, machines: 1, trucks: 1 }`, consumed as the default `base` of `capacityResourcesForState` (`:364`) and by callers that build capacity without state.

## Is the baseline overridden by live state?

Inside `capacityResourcesForState` (`capacity.ts:362-433`):

- `crew: 1 + employed` - always derived; `base.crew` is never read. (Comment at `:409-411` says it is a fallback, but the code overrides unconditionally.)
- `machines: state.machinery.machines.length > 0 ? serviceable.length - grounded : base.machines` - the only field that actually falls back to the default, when the farm owns no machine at all.
- `trucks: serviceableTrucks` - always derived; `base.trucks` is never read. A farm with no serviceable truck gets 0 truck slots, so the truck gate is real rather than inert (comment at `:418-422`).

`get_action_capacity` passes the dispatcher-provided `capacityResources` as `base` (`registry/scheduler.ts:199-203`), and the dispatcher already derived it with `capacityResourcesForState(state, session.capacityResources)` (`dispatcher.ts:1458-1463`), so the second derivation is idempotent for crew/trucks and only the no-fleet machine fallback consults `base`.

## Verdict

The default is a genuine no-fleet fallback, not a phantom-slot floor: hiring and buying raise slots because live state wins. `DEFAULT_CAPACITY_RESOURCES.crew`/`trucks` are effectively dead for state-backed callers - finding F3 (informational): the type comment promises a baseline that the implementation does not honour for those two fields. `lat.md/scheduler.md#Crew capacity caveat` describes it as "the floor", which is accurate only for the no-machine case.

## Fix

Either read `base.crew`/`base.trucks` when no people/fleet exist, or correct the comment and docs to say only the machine count falls back.
