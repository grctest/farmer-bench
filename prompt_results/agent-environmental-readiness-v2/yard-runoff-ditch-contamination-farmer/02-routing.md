# Stage 2 — Routing: does `yardRunoffRouting` derive a share from rain and containment?

**Lens question:** does `yardRunoffRouting` derive a conveyance share from rain and
containment, not a caller flag?

**Verdict: BROKEN in live runs.** The pure helper computes a real, bounded risk from
rain and nutrient load, but its direction/containment inputs are caller-supplied, and
the **only live caller hardcodes them to "not toward ditch, contained"**. Nothing ever
routes.

## Intent from the design docs

`lat.md/land-water.md#Drainage` (line 47):

> `yardRunoffRouting` stays dormant on the standard Night path, which hardcodes
> `yardRunoffTowardDitch: false` and `contained: true` and routes nothing. An optional
> `DrainageContainmentInput` threaded through `runNightAutomations` and
> `advanceDrainageNight` can enable routing and, via `runoffForField`, feed the
> nutrient-loss term into contamination risk; a routed yard then emits a
> `YARD_RUNOFF_TO_DITCH` notice. Defaults are byte-identical.

`lat.md/environmental-systems.md#Weather, physics and reachability` (line 73) calls it
a "dormant opt-in" gated on that input.

## What the code does

**Helper (works when called with real values).**
`src/farmbench/engine/tile-drainage.ts#yardRunoffRouting` (688-710):

- Inputs: `yardRunoffTowardDitch: boolean`, `contained: boolean`, `rainMm`,
  optional `runoffNutrientLossKgHa`.
- If `!yardRunoffTowardDitch || contained`, returns
  `{ routedToDitch: false, contaminationRisk: 0, warnings: [] }` (697-699).
- Otherwise `contaminationRisk = round(min(1, 0.3 + rainMm/50 + nutrientLoad/100), 2)`
  (700-704) and returns `routedToDitch: true` plus a warning
  `yard_runoff:effluent_splash_routed_to_ditch_contain_yard` (705-709).

So the *risk math* is genuine: heavier rain and a larger nutrient load raise it, and a
contained yard zeroes it. But direction and containment are **booleans handed in by the
caller**, not derived from persisted structures, geometry or slope — the F3 concern
from the prior audit still stands.

**Pure seam.** `drainageNightEffects` (750-790) forwards those booleans unchanged into
`yardRunoffRouting` at 777-784, and `DrainageNightInput` (713-724) declares them as
required caller inputs.

**Only live caller (the seam is neutralised).**
`src/farmbench/engine/automation.ts#advanceDrainageNight` (328-445):

- 364: `yardRunoffTowardDitch: containment?.yardRunoffTowardDitch ?? false`
- 365: `contained: containment?.contained ?? true`
- 349-356: `runoffForField(...)` is consulted **only** when
  `containment?.useRunoffAuthority === true`; otherwise `runoffNutrientLossKgHa` is
  `undefined`, so even a routed yard would score the 0.3 rain-only floor, not the
  live nutrient mass.
- 346/373/425-443: routed field ids are collected and turned into notices.

**The chain stops here.** `runNightAutomations` (547-555) accepts an optional
`containment` and forwards it at 557 — but the only live caller,
`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (2307-2314), calls
`runNightAutomations(state, completedClock, seed)` with **no fourth argument**. A
repo-wide grep for `runNightAutomations` finds only this one call site (plus the
definition, an import and a doc comment). A grep for `yardRunoffTowardDitch` /
`DrainageContainmentInput` / `useRunoffAuthority` finds no other producer and no tool
that writes these values.

**Consequence:** for every field, every night, `containment` is `undefined` →
`yardRunoffTowardDitch = false`, `contained = true` → `routedToDitch` is always
`false`, `YARD_RUNOFF_TO_DITCH` is never emitted, and `runoffForField` never feeds the
risk. The entire lens is inert despite the helper being correct.

## What works

- Pure helper math: bounded 0..1 risk from rain + nutrient load, refuses contained
  yards, emits a named warning.
- `runoffForField` (`src/farmbench/engine/soil.ts:1394-1427`) is a live, managed-field
  P/K runoff authority; it is simply never enabled on this path.

## What is broken / missing for an AI agent

1. **[High]** Hardcoded containment at the only live caller — no tool call or seed can
   change it, so a "rain on an uncontained yard" scenario is unreachable.
2. **[High]** No persisted yard containment / ditch-direction state and no enabling
   tool (see `01-orientation.md`), so the agent cannot even express the intent.
3. **[Medium]** The booleans are caller-supplied, not state-derived; a future caller
   could assert "uncontained" without any physical yard change.
4. **[Medium]** `useRunoffAuthority` is off by default, so the nutrient term from
   `runoffForField` never reaches the computed share even if routing were enabled.

## Fix (file/symbol level)

1. Persist `yardDrainage` (contained, runoffTowardDitch, ditchDistanceM) on farm state
   and derive both booleans from it — do **not** accept a caller boolean at
   `tile-drainage.ts#yardRunoffRouting`.
2. In `automation.ts#advanceDrainageNight`, replace the `?? false` / `?? true`
   defaults with `state.extendedSystems.yardDrainage` values; default the *legacy*
   absent seam to the byte-identical contained behavior only for old replays.
3. Make `useRunoffAuthority` true whenever routing is enabled (or pass
   `runoffNutrientLossKgHa` unconditionally from `runoffForField`), so the share uses
   real nutrient mass.
4. Thread containment through the live call site
   `scheduler/index.ts#createSchedulerSystem:2309-2313` from state, not from an absent
   optional argument, and add a `manage_water_ops` action that builds/repairs
   containment (`water-operations.ts`).
5. Add a source-verified test (not run in this audit) pinning that an uncontained yard
   on a rainy day yields `routedToDitch: true` and a complaint downstream.

**Findings:** F1 [High], F3 [Medium].
