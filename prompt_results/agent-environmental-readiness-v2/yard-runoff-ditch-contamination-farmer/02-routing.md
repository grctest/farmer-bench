# Stage 2 - Routing

Does `yardRunoffRouting` derive a conveyance share from rain and containment, not a caller
flag?

**Verdict: the helper YES; the live caller NO.** The helper is neutralized by hardcoded
containment at its only Night call site.

## Helper

`src/farmbench/engine/tile-drainage.ts#yardRunoffRouting` (lines 686-708):

```
if (!input.yardRunoffTowardDitch || input.contained) {
  return { routedToDitch: false, contaminationRisk: 0, warnings: [] };
}
const nutrientLoad = Math.max(0, input.runoffNutrientLossKgHa ?? 0);
const contaminationRisk = round(min(1, 0.3 + rainMm / 50 + nutrientLoad / 100), 2);
return { routedToDitch: true, contaminationRisk, warnings: [...] };
```

It is caller-free in the sense that it derives risk from rain and nutrient load rather
than accepting a risk number, but it still trusts two booleans (`yardRunoffTowardDitch`,
`contained`) supplied by the caller.

## Live call chain

`drainageNightEffects` (`tile-drainage.ts`, lines 748-788) passes the booleans into the
helper. Its only caller is `advanceDrainageNight`
(`src/farmbench/engine/automation.ts`, lines 287-404), which reads them from an optional
`containment` argument:

```
yardRunoffTowardDitch: containment?.yardRunoffTowardDitch ?? false,
contained: containment?.contained ?? true,
runoffNutrientLossKgHa: containment?.useRunoffAuthority === true
  ? runoffForField({field, precipMm}).phosphorusKgHa + ...potassiumKgHa
  : undefined,
```

The only caller of `runNightAutomations` is the scheduler Night pass
(`src/farmbench/engine/scheduler/index.ts`, lines 2234-2241), and it passes **no
containment argument**. Therefore every term is the default: not toward the ditch, fully
contained, no nutrient load. `yardRunoffRouting` always returns
`routedToDitch: false, contaminationRisk: 0`.

## Consequences

- `runoffForField` (`src/farmbench/engine/soil.ts`, lines 1379-1412) is dead on this path
  (`useRunoffAuthority` is never true); it has live callers elsewhere
  (`agronomy-field-weather.ts`, `observability.ts`), so the function itself is not dead.
- The `YARD_RUNOFF_TO_DITCH` notice branch (`automation.ts`, lines 384-402) can never run.
- No state records yard runoff direction or containment, so even a seed with heavy rain
  cannot route.

## Fix sketch

Persist a yard record (containment, distance to ditch, direction) on `FarmState`, set it
from a tool, and pass it into `runNightAutomations` from the scheduler. Derive
`yardRunoffTowardDitch` from the yard geometry and rain direction rather than a caller flag.

## References

- Design intent: `lat.md/land-water.md#Drainage`,
  `lat.md/environmental-systems.md#Manure management`.
- Source: `src/farmbench/engine/tile-drainage.ts#yardRunoffRouting`,
  `src/farmbench/engine/automation.ts#advanceDrainageNight`,
  `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`.
