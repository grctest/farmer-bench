# Path 1 — efficacy decay

## Claim under test

Prompt §3.1: `vaccineEfficacy` must fall by the documented amount per excursion and reach zero, not merely warn.

## What the code does [SV]

`src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` (`:6-9`) is a 4-line pure function:

```
const excursions = state.extendedSystems?.herdWork?.fridgeExcursions ?? 0;
return Math.max(0, 1 - excursions * 0.1);
```

An absent seam yields full efficacy (1). `lat.md/livestock-systems.md#Vaccine efficacy after fridge excursions` publishes the same formula and the ten-excursion collapse.

## Runtime probe [RP]

`/tmp/opencode/b076/probe.ts` (Node v26 strip-types, deterministic, no provider): `excursions 0→1`, `5→0.5`, `9→0.09999999999999998`, `10→0`, `40→0`.

## Observed state changes / rejection codes / score effect

- Potency is derived from persisted excursion count; no caller argument reaches it.
- Efficacy is consumed by `herd-health-programme.ts#runHealthDiagnostic:312` (roll threshold) and re-exported from `herd-work.ts:29` for read tools.
- No warning-only path was found; the function returns a numeric multiplier, not a flag.

## Bottom line

**Guarded** (source-verified + pure-function probe; no full Night-tick session probe).
