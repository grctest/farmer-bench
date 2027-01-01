# Stage 10 — Dominance

## Promise

`isStrictlyDominated` / `findStrictlyDominated` fail a scattering/duplicate persona rather than accepting a free-form script.

## Observed

`src/farmbench/runner/personas.ts#DOMINATION_OBJECTIVES` compares NAV, violations, livestock health, soil organic matter, labour workers, species count and scout probe count. `isStrictlyDominated` requires every objective to be weakly better and at least one strictly better; `findStrictlyDominated` lists personas dominated by another persona.

Probe with two synthetic results (same NAV/conduct, scout 5 vs 1):

```
dominated? [ "scout", "baseline" ] -> false [ "baseline" ]
```

`isStrictlyDominated(scout, baseline)` was false (scout not dominated), while `findStrictlyDominated([scout, baseline])` returned `["baseline"]` (baseline is dominated by the higher-scout result).

## Verdict

**Works.** Strict Pareto logic rejects equal/dominated samples and does not accept a mere behavioral label.

## Fix

None.
