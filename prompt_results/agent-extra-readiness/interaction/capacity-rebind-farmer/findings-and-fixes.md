# Findings and fixes — capacity rebind

Re-audited against current `src/` on 2026-11-28. Every finding cites a current file/symbol pair with its live-caller chain or a recorded seed-1 probe.

## F2 — Medium: session-base multipliers override live injury and onboarding state

`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:228-239` keeps `base.effectiveCrewHoursFactor` when present instead of the derived `effectiveWorkerCrew / employed` (`:203-210`), and keeps `base.ownerCapacityMultiplier` instead of `ownerCapacityMultiplier(state.extendedSystems?.ownerInjury)` (`:237-239`). `runner/dispatcher.ts#createSession:369,425` stores the caller-supplied base for the whole session. **[source-verified] [runtime-probed]**

**Live-caller chain:** `runScheduler` (`scheduler/index.ts:620,1854`) and `phaseCapacity` (`:695`) consume these values; `dispatcher.ts:392` reports them.

**Impact:** a session configured with `ownerCapacityMultiplier: 1` or `effectiveCrewHoursFactor: 1` makes a mid-season owner injury (zero productive hours) or a ramp-up crew invisible, so dispatch books phantom hours. Seed-1 probe: injured owner's derived multiplier 0 was overridden to 1.

**Fix:** always derive these two multipliers from state, and expose `base` overrides only for tooling/tests behind an explicit `allowOverride` flag. Add an assertion that `phaseCapacity` agrees with `ownerCapacityMultiplier(state.extendedSystems?.ownerInjury)` each tick.

## F3 — Low: `base.crew` is silently discarded; published default is misleading

`capacity.ts:227` sets `crew = 1 + employed` and never reads `base.crew`, although `DEFAULT_CAPACITY_RESOURCES.crew = 2` (`:68`) and `CapacityResources.crew` is documented as a base input (`:41-63`). `phaseCapacity` consumes `resources.crew` (`:321`). `lat.md/scheduler.md#Capacity` and `#Crew capacity caveat` still call the default a "floor". **[source-verified] [runtime-probed]**

**Impact:** an operator-supplied crew base is inert; the published default implies two slots even when only the owner is on payroll. The live derivation gives 1, which is correct, but callers and docs are misled.

**Fix:** change the published default to `crew: 1` and document `crew` as derived-only, update `lat.md/scheduler.md` to say "fallback only when no state is present", **or** honour `base.crew` as an explicit floor via `Math.max(base.crew, 1 + employed)`.

## Now fixed (removed from open findings)

- **Raised `base.machines` masked new machine purchases** — `capacity.ts:231-232` now uses `state.machinery.machines.length > 0 ? serviceable.length : base.machines`. Seed-1 probe with base 4 and one tractor returns `machines:1`. **[committed-artifact d65e9624, 2026-11-28 00:33]**
- **Truck phantom-slot floor** — `trucks` is strictly the serviceable truck fleet (`:236`); no floor remains. **[source-verified]**

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F2 | Medium | Base multipliers suppress live injury/onboarding capacity state |
| F3 | Low | `base.crew` ignored; published default `crew:2` and lat.md "floor" wording misleading |
