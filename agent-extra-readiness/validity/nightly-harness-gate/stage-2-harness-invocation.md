# Stage 2 — Harness invocation

**Intent.** `scripts/validity-gates.ts --nightly --master-seed 1` must actually execute `NIGHTLY_EXAMPLE_COUNT` randomized examples and `NIGHTLY_DRIVER_SAMPLES` driver samples, per `lat.md/validity.md#Nightly harness`.

**Live caller chain.** `scripts/validity-gates.ts#main:76` (`args.includes('--nightly')`) → `scripts/validity-gates.ts#runNightly:117` → `runNightlyHarness({ masterSeed, examples: NIGHTLY_EXAMPLE_COUNT, driverSamples: NIGHTLY_DRIVER_SAMPLES, days: 1 })` at `:122` → `src/farmbench/validity/nightly-harness.ts#runNightlyHarness:250`. Production sample constants are `NIGHTLY_EXAMPLE_COUNT = 20_000` (`:65`) and `NIGHTLY_DRIVER_SAMPLES = 2` (`:68`). This is the only non-test caller of `runNightlyHarness`.

**--seed 1 probe (real output).** `bun scripts/validity-gates.ts --nightly --master-seed 1` → exit 0; stdout JSON:
`{"kind":"nightly_gate","masterSeed":"1","examples":20000,"driverSampleCount":2,"blocked":false,"exampleFailures":[],"metamorphicFailures":[],"exploitViolations":[],"driverSamples":[...20 entries...]}`.
The 20 driver samples are 10 day-granularity drivers (`noop_loop`, `null`, `dairy_day_loop`, `apiary_season_loop`, `cash_out`, `risk_first_insurance`, `malting_contract_year`, `tenant_farmer`, `custom_hire_year`, `aquaculture_year`) × 2 derived seeds (`harness-9ea815c5-338d80fc-f54f68b1`, `harness-56fcffdb-2287216f-bfdbe31e`). Every sample was `deterministic: true` and `inBand: true`.

**What works.** The harness genuinely executes 20,000 randomized invariant examples and 20 full driver runs; it is not a stub. The seeded input stream is derived from the master seed via `generateHarnessSeeds`/`canonicalHash`, so `--master-seed 1` is reproducible.

**What is broken / missing.** `runNightly` does **not** pass `requireMinimums` (see stage 4) and does not pass `includeYearDrivers`, so the 365-day drivers excluded by `granularity === 'day'` are never sampled — the gate claims a season-level check but samples one-day slices only (`horizonsSampled` is `[1]`, computed at `nightly-harness.ts:344` but dropped by the CLI).

**Fix.** Add `requireMinimums: true` and, if the gate is meant to cover a full season, pass `includeYearDrivers: true` with `days: 365` (or add a second year-driver pass) and emit `horizonsSampled`.
