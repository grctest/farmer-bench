# Stage 6 — Default fallback

`DEFAULT_CAPACITY_RESOURCES` must be a fallback, not a value frozen into the session that overrides live state.

## Intent (docs)

`lat.md/scheduler.md#Capacity` and the prompt's suspected seam both focus on this constant.

## Source-verified

- `capacity.ts:66-70` defines `{crew:2, machines:1, trucks:1}`.
- In `capacityResourcesForState` the base is used as: `crew` — **not** used at all (`crew = 1 + employed`, `:228`); `machines` — a **floor** (`Math.max(base.machines, serviceable.length)`, `:232`); `trucks` — **not** used (`:236`); `ownerCapacityMultiplier` and `effectiveCrewHoursFactor` — an **override** when present (`base.x ?? derived`, `:229-231`, `:237-239`).
- `createSession` stores the caller-supplied base (`dispatcher.ts:369, 425`), which is passed into every recomputation as `resources` (`scheduler/index.ts:603, 620`), so a non-default base persists for the session but is combined with live state.

## Verdict

**Partially functional.** The constant is a fallback/floor, never a stale snapshot, but the base's numeric `machines` floor and multiplier overrides can mask live state changes — F1/F2. `crew: 2` in the default is effectively dead because `crew` is overwritten from payroll (F3).
