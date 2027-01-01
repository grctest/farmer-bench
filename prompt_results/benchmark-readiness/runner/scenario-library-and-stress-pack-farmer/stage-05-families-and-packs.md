# Stage 05 — Families and packs

## Promise

`SCENARIO_FAMILIES` and `STRESS_SCENARIO_PACKS` reference only existing scenarios; `assertScenarioFamilies` is the module-load guard and rejects duplicate, empty or unknown-scenario families.

## Observed

`src/farmbench/runner/scenario-library.ts#assertScenarioFamilies()` is called at module load (after `SCENARIO_FAMILIES`). Probe:

```
dup family rejected: duplicate scenario family F1
empty family rejected: scenario family F1 has no scenarios
unknown family ref rejected: scenario family F1 references unknown scenario nope
```

Every family scenario id and every pack arm resolved through `loadScenario` without error. However `familyFidelityReport()` reports:

```
{"families":26,"distinctConfigs":13,"duplicates":[...17 duplicate families...]}
```

Seventeen of the 26 Plan 21 families are aliases over the same 13 canonical scenario configurations (for example `S-W1` and `S-W5` both use `survivalist-stress-delayed`).

## Verdict

**Mostly works; reporting quality caveat.** Referential integrity is enforced at module load. The duplicate-family count is not an integrity failure (the docs say family labels are reporting axes), but it means many "families" are not distinct stress experiments.

## Fix

Either accept the aliasing explicitly in the family docs, or give each family a distinct scenario configuration. Keep the module-load guard.
