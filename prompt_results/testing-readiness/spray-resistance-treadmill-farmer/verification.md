# Verification log - spray-resistance treadmill farmer

Environment: Bun 1.4.5, Linux x64, current tree. No source, test, catalog,
config or `lat.md` file was modified; only this report folder was written.

## Executed (runtime probes)

`/tmp/opencode/spray-probe.ts` imported the current engine modules directly and
printed:

- `resistanceFactorAfterSpray` by same-mode streak (1..6): `[0, 0.1, 0.2, 0.3,
  0.4, 0.5]`; five under-dosed passes: `0.75`; tank-mix conflict: `0.05`.
- `resistanceStampAfterPass` by streak (1..5): `[0.06, 0.16, 0.26, 0.36, 0.46]`.
- `crossFieldResistanceUplift(0.8, cleaned)` = `0`; uncleaned = `0.16`;
  `(1, uncleaned)` = `0.2` (cap).
- `projectResistanceTrajectory`: 5 seasons x 4 same-mode uses =
  `[0.6,1,1,1,1]`; 3 seasons x 2 under-dosed uses = `[0.4,1,1]`.
- `reiUntilTickFromHours(applicationTick, hours)`: with a 12 h REI at
  application ticks 0/6/12/48 the results are 2/8/14/50 (two 6-h ticks of
  protection).
- `PRODUCT_MODE` five products -> broadleaf/grass/insecticide/fungicide;
  unknown product -> undefined.
- `certifiedRateMultiplier(false/true)` = `1`/`0.5`; `heatInjuryFactor(25/32/40C)`
  = `1`/`1`/`1.64`.

## Source read (not executed)

`application-constraints.ts` (resistance, REI, labels), `pests.ts`
(projection), `agronomy.ts` (`fieldMoaResistance`, `fieldPestQuality`),
`crop-operations.ts` (spray settlement, weed stamp), `sprayer-hygiene.ts`
(changeover, contamination, rinsate, cleanout), `crop-interventions.ts`
(drift, REI override), `community.ts` (complaint kinds, standing),
`safety.ts`, `safety-system.ts`, `labour-compliance.ts`,
`registry-work-orders.ts`, `registry/sprayer-hygiene.ts`,
`registry-work-order-activation.ts`, `registry/machinery/hire-contractor.ts`,
`work-order-label-checks.ts`.

## Not run (forbidden or too heavy)

- `bun test`, golden tests, coverage, the `check` chain and benchmark scripts.
- A full sprayed season through the CLI (hours of simulation); therefore
  measured season-level yield, complaint and injury counts are **not** claimed.
- Any live model provider.

## Limitations

- Pure-function probes show what the formulas produce, not how often a season
  reaches those inputs.
- `lat.md` docs were read as intent; where doc and code differed (opt-in
  hygiene) the code is reported as the observed behavior.
