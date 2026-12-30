# Routing

## Scope

Does `yardRunoffRouting` derive a conveyance share from rain and containment,
not a caller flag?

## Source findings

`src/farmbench/engine/tile-drainage.ts:843` (`yardRunoffRouting`) takes:

- `yardRunoffTowardDitch: boolean`
- `contained: boolean`
- `rainMm: number`
- optional `runoffNutrientLossKgHa`

It returns `routedToDitch: false` when `!yardRunoffTowardDitch || contained`,
otherwise `contaminationRisk = min(1, 0.3 + rainMm/50 + nutrientLoad/100)` and
one warning string. **Both containment inputs are caller booleans, not state.**

`drainageNightEffects` (`tile-drainage.ts:905`) forwards them from
`DrainageNightInput`. `advanceDrainageNight` (`automation.ts:334`) fills them
with `containment?.yardRunoffTowardDitch ?? false` and
`containment?.contained ?? true` (`automation.ts:370-371`) — i.e. a strict
no-op unless a `DrainageContainmentInput` is passed.

The only live caller of `runNightAutomations` is the scheduler
(`src/farmbench/engine/scheduler/index.ts:2326`), which calls
`runNightAutomations(state, completedClock, seed)` with **three arguments** — no
containment input. So the live Night pass always passes
`yardRunoffTowardDitch: false, contained: true` and routing never fires.

There is also no persisted yard containment record in `FarmState` and no tool
that can set one (see [01-orientation.md](01-orientation.md)), so the helper
cannot be driven from state even in principle.

## Runtime probe (seed 1)

`probes/probe-routing.seed1.ts` / `probes/probe-routing.seed1.out`:

| Case | Result |
|---|---|
| `toward=false, contained=false, rain=30` | `routedToDitch: false` |
| `toward=true, contained=true, rain=30` | `routedToDitch: false` |
| `toward=true, contained=false, rain=0` | `routedToDitch: true`, `contaminationRisk: 0.3` |
| `toward=true, contained=false, rain=30` | `routedToDitch: true`, `contaminationRisk: 0.9` |
| `toward=true, contained=false, rain=30, nutrient=100` | `routedToDitch: true`, `contaminationRisk: 1` |
| Live default Night on 46 mm wet day (day 151) | 0 `YARD_RUNOFF_TO_DITCH` notices |
| Programmatic uncontained Night on same day | 1 `YARD_RUNOFF_TO_DITCH` notice |

The probe also confirms the seam works programmatically: passing
`{ yardRunoffTowardDitch: true, contained: false, useRunoffAuthority: true }`
to `runNightAutomations` produces the routed notice. The defect is purely that
no state or live caller ever supplies it.

## Notes

- Because the routing predicate is a caller flag, `contained: false` alone
  routes regardless of rain; at `rainMm: 0` it still reports `routedToDitch` and
  `contaminationRisk: 0.3`. A rain threshold or runoff-nutrient gate is missing.
- `useRunoffAuthority` computes `runoffForField` for the nutrient term, but that
  helper returns zeros for an unmanaged field (`soil.ts:1394`), so on an
  unmanaged default yard the nutrient term stays 0.

## Status

- Evidence class: `source-verified`, `runtime-probed` (seed 1)
- Runtime probe: `probes/probe-routing.seed1.ts`
- Outcome: **broken** — `yardRunoffRouting` consumes caller booleans rather than
  state, and the live path hardcodes the neutralising values.
