# Findings and fixes — capacity rebind

Severity order: High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain. No runtime probe was run (bun unavailable); see [README.md](README.md).

## F1 — Medium: a raised `base.machines` floor can mask a new machine purchase

**File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:232` — `machines: Math.max(base.machines, serviceable.length)`. `base` defaults to `DEFAULT_CAPACITY_RESOURCES` (`capacity.ts:66-70`) but is supplied by `createSession` (`runner/dispatcher.ts:369, 425`) and passed to `runScheduler` (`scheduler/index.ts:603, 620-624`) and `get_action_capacity` (`tools/registry/scheduler.ts:185`).

**Impact:** with an operator-supplied base of e.g. `machines: 4`, buying a second tractor leaves `serviceable.length = 2 < 4`, so `machines` stays 4 in both dispatch and `get_action_capacity`. The purchase persists in state but never raises slots until the fleet exceeds the base — the agent sees no throughput delta and cannot tell whether the buy worked.

**Fix:** treat `base.machines` strictly as a fallback when state has *no* machines (`serviceable.length === 0`), e.g. `machines: serviceable.length > 0 ? serviceable.length : base.machines`; publish the derived fleet count in `get_action_capacity` so the base/derived distinction is visible.

## F2 — Medium: session-base multipliers override live injury and onboarding state

**File/symbol:** `capacity.ts#capacityResourcesForState:229-231` keeps `base.effectiveCrewHoursFactor` when present instead of the derived `effectiveWorkerCrew / employed` (`:204-211`); `:237-239` keeps `base.ownerCapacityMultiplier` instead of `ownerCapacityMultiplier(state.extendedSystems?.ownerInjury)`. `createSession` stores the caller-supplied base (`dispatcher.ts:369, 425`) for the whole session.

**Impact:** a session configured with `ownerCapacityMultiplier: 1` or `effectiveCrewHoursFactor: 1` makes a mid-season owner injury (zero productive hours) or a ramp-up crew invisible to `phaseCapacity` (`capacity.ts:319-322`), so dispatch books phantom hours. This is the converse of the suspected frozen-default seam and is a real cross-domain leak.

**Fix:** always derive these two multipliers from state and expose `base` overrides only for tooling/tests behind an explicit `allowOverride` flag; add an assertion that `phaseCapacity` agrees with `ownerCapacityMultiplier(state.extendedSystems?.ownerInjury)` each tick.

## F3 — Low: `base.crew` is silently discarded

**File/symbol:** `capacity.ts:228` sets `crew = 1 + employed` and never reads `base.crew`, although `DEFAULT_CAPACITY_RESOURCES.crew = 2` (`capacity.ts:67`) and `CapacityResources.crew` is documented as a base input (`capacity.ts:41-63`). `phaseCapacity` consumes `resources.crew` (`capacity.ts:321`).

**Impact:** an operator-supplied crew base is inert; the published default `crew: 2` implies two slots even when only the owner is on payroll. The live derivation gives 1, which is correct but makes the constant misleading for callers.

**Fix:** change the published default to `crew: 1` (owner only) and document `crew` as derived-only, or honour `base.crew` as a *minimum* via `Math.max(base.crew, 1 + employed)` with a clear note that it is a floor.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | `Math.max(base.machines, ...)` masks purchases under a raised base |
| F2 | Medium | Base multipliers suppress live injury/onboarding capacity state |
| F3 | Low | `base.crew` ignored; published default `crew:2` misleading |
