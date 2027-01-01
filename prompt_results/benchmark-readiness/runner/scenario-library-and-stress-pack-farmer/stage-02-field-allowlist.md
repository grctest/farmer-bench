# Stage 02 — Field allowlist

## Promise

`SCENARIO_FIELDS` admits only supported configuration fields and rejects unknown fields before any run.

## Observed

The allowlist lives at `src/farmbench/runner/scenario-library.ts` as a module-private `const SCENARIO_FIELDS = new Set([...])` containing `id,title,seed,driverId,days,note,inspectionProbability,stance,difficulty,observability,perturbation,pairedWith,oracleForecast`.

`assertScenarioLibrary` walks `Object.keys(scenario)` and rejects any key outside the set. Probe:

```
unknownField rejected: scenario x has unknown field foo
```

The symbol is **not exported**; `Object.keys(await import('.../scenario-library.ts')).filter(k => k.includes('SCENARIO_FIELDS'))` returned `[]`. The prompt and docs refer to `#SCENARIO_FIELDS` as a named symbol, so it is not directly inspectable from the public surface.

## Verdict

**Validation works; exposure gap.** Unknown fields are rejected correctly. The allowlist is not published/exported, so an operator cannot import it to verify drift against the docs.

## Fix

Export `SCENARIO_FIELDS` (and keep it in the ops API manifest if the API contract promises it), or update the prompt/doc link to a non-symbol reference. No validation logic change needed.
