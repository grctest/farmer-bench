# Evidence and settlement

## Scope

Does a fixed-seed 365-day year produce observable evidence that the partial-coverage guarantee
holds, or is the mechanic cosmetic?

## What the year-scale artifact says

The only committed 365-day seed-1 artifact is
`docs/reference/scripted-year-baseline.json` (driver `scripted_farm_year`, `days: 365`):

- seed 1: `outcome: "completed"`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`,
  `profitCents: -23045970`, `profitable: false`, `harvestedCropLots: 0`, `finalHash:
  362bcd64…`.
- None of the artifact's keys or 12 scenario rows mention `workedFraction`, `doneRuns`, `partial` or
  `coverageMask` (probe 8 `mentionsPartialCoverage: false`).

So the committed year-scale evidence does **not** exercise or assert the partial-coverage guarantee;
it is a scripted-driver endpoint, not the partial-coverage farmer, and it is unprofitable
(−$230,459.70, zero harvested lots). There is no golden/reference scenario that runs a 2× half-field
pass and asserts that only the worked zone changed or burned.

## What the short probes settle

- Probe 2 drives the real dispatcher (public tools only) through planting and a zone-scoped
  `fertilise_field` (`rate_lb_ac: 250`, `zoneId: 'Z-01'`). The work order completes in one afternoon
  (`clock: day 122 afternoon`), commits `Z-01`, writes
  `zoneApplicationLogs['WO-002:Z-01']` with `ratePerAcre: 250`, `workedFraction: 1`, and moves Z-01
  nitrogen 95 → 282.7 while Z-02 stays 95. So the deposit **is** cleared and settled, not cosmetic.
- Probe 3/4/5 establish the same for the pure kernels: local deposit, local spray damage, local pest
  spillover, all no-op on non-target zones.
- Probe 1/2 show the settlement is not observable to the agent: `get_grid_status` does not publish
  nutrient/spray rasters or a burn receipt; completed order observations carry only `zoneProgress` and
  a `coverageNote`, never the mask or `workedFraction`.

## What is missing

- **No year-scale evidence of the lens.** No committed artifact records a partial-field pass or
  asserts the "never mean-dilute field-wide" invariant at year scale.
- **No settlement observable.** There is no tool that reads per-zone N/P/K change, `sprayDamage`
  or `damage01`/burn after an application, so an agent cannot verify the guarantee it is told to
  exploit.
- **No per-zone application ledger exposure.** `zoneApplicationLogs` is stored on the field but
  `get_fertilizer_applications` reads only work-order aggregates (`completedFertilizerApplications`
  in `engine/compliance.ts`), and `variable_rate_apply` returns only the VRA plan log; an agent
  cannot see the `workedFraction` that actually settled.
- **Economic result not probed** at full-year scale (see Limitations in [verification.md](verification.md)):
  only short-window `--seed 1` dispatcher runs were executed.

## Evidence

- `runtime-probed`: `probes/probe-08-evidence-settlement.seed1.ts` / `.out`,
  `probes/probe-02-coverage-truth.seed1.ts` / `.out`
- `source-verified`: `docs/reference/scripted-year-baseline.json`;
  `src/farmbench/engine/compliance.ts#completedFertilizerApplications`;
  `src/farmbench/tools/registry/observe.ts` (`get_fertilizer_applications`)
- `doc-verified`: `lat.md/simulation.md`, `lat.md/spatial-internals.md#Cell nutrient and spray
  health`

## Outcome

**Live at zone scale, unproven at year scale and unobservable to the agent.** The guarantee is real
in state mutation; no fixed-seed year artifact or tool surface lets the agent confirm it.

**Post-implementation (2026-12-31): fixed for observability and zone-settlement evidence.**
`get_work_orders` publishes `workedFraction`/`coverageRuns`, zone reads publish `qDay`/`burn`/
`sprayDamage`/application logs, and the new regression suite asserts mask-aware settlement and
zone-scoped manure. The committed 365-day reference artifact remains unchanged (no partial-coverage
signal), so year-scale evidence is still limited to short fixed-seed probes.

