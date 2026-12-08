# Verification

How each finding was checked, and what was not run.

## Method

- Read-only static audit of `src/farmbench` and the non-test `lat.md` docs. No `bash`, no live model provider, no full 365-day run was executed in this environment.
- Every symbol claim was checked against the file listed in the finding, by reading the surrounding implementation, not just the doc.

## Per-finding evidence

| Finding | Verified by |
|---|---|
| F-1 | Read `COUNTERFACTUAL_SPECS` entry at `lifecycle-drivers-environmental.ts:774-781`; it is `fieldLens` over compaction/N. |
| F-2 | Read `crustingRainFieldTransform` (`:480-503`) and `cropWeatherStress` (`crop-zones.ts:1573-1578`); patch field ≠ read field. |
| F-3 | Read `agronomy.ts:1508-1510` (night-only accumulator) and `observability.ts:617-620` vs `:2717-2748`. |
| F-4 | Read `registry-work-order-planting.ts:771-796`. |
| F-5 | Read `agronomy.ts:1768-1771` and `timing-curves.ts:810-832`. |
| F-6 | Read `timing-curves.ts:233-245`. |
| F-7 | Read `crop-zones.ts:1579-1586`. |

## Not verified / limits

- The claimed double-pricing in F-5 depends on the harvest valuation path (`yield.ts`), which was not fully traced; it is reported as a risk requiring a test, not a proven defect.
- No numeric 365-day profit comparison was produced, because running the simulation requires executing the project (no `bash` permitted here) and the persona lens itself is the F-1 defect.
- Crust texture coverage (silt-loam/clay returning zero) was observed but not judged wrong; it is noted in stage 3 rather than filed as a finding.

## Enhancement pass

Static re-verification against current source; no run, test, model provider or
lat CLI was invoked (runtime not re-probed).

- F-1: `lifecycle-drivers-environmental.ts:774-781` unchanged (`fieldLens` over
  compaction + N, arms `replanted`/`crusted`); the only crust-named lens is at
  `:1834-1841`.
- F-2: `:498` patches `rainMmLast48h`; `crop-zones.ts:1573-1578` reads
  `rainMmLast24h`/`stand.crustRain48hMm`. `weather.ts:118-121` also overwrites
  `rainMmLast48h` nightly.
- F-3: `agronomy.ts:1508-1510` night-only; `observability.ts:617-620` versus
  `:2717-2720`.
- F-4: `registry-work-order-planting.ts:785-793` literals; remaining GDD already
  computed at `:772`.
- F-5 invalidated: harvest population comes from `populationFactor`
  (`crop-completion.ts:1042, 1118`), not from the crust-reduced
  `emergedPlantsPerAcre` (`agronomy.ts:1959`; telemetry at
  `crop-completion-harvest.ts:1444-1446`).
- F-6 corrected: `timing-curves.ts:244` still hardcodes `'loam'` but has no
  in-tree callers; the live path passes `field.soil.texture`
  (`crop-zones.ts:1585`).
- F-7: `crop-zones.ts:1579-1581` unchanged.
- NEW-01: population authority split (`crop-completion.ts:1042, 1118` versus
  `agronomy.ts:1959`, `crop-operations.ts:2065-2088`).
- NEW-02: `observability.ts:2747-2750` versus `crop-zones.ts:1603-1612`.

Read queries used (grep scoped to `src/farmbench`): `crustingRainFieldTransform`,
`crustingStandFactor`, `crustingEmergenceLossFraction`, `crustEmergenceFactor`,
`crustRain48hMm`, `replantEconomics`, `nextFieldRainAccumulator`,
`populationYieldFactor`, `emergedPlantsPerAcre`, `populationFactor:`,
`paired-rain-crusting`.

Evidence classes: all dispositions source-verified; no runtime-probed or
historical claims. The 365-day profit comparison still requires a run and is
not available without shell execution.
