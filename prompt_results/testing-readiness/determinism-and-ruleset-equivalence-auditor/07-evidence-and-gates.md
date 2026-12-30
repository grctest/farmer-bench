# Invariant 7 — Evidence, metamorphic, nightly harness and published gates

**Verdict: harnesses PASS; committed golden/reference evidence FAIL (stale).**

## Intent (docs)

- `lat.md/validity.md#Publication gates`: V1–V9 + V13 mandatory, V10–V12 conditional; missing evidence fails closed. V4 covers golden coverage; V13 requires exploit and metamorphic coverage.
- `lat.md/validity.md#Nightly harness`: 20,000 randomized examples, determinism via double-run hash equality, band membership per driver, blocked flag.
- `lat.md/validity.md#Calibration and performance` and `lat.md/validity-evidence.md`: metamorphic relation suite, calibration bands, exploit bots.
- `lat.md/validity.md#Default and strict publication profiles`: strict profile requires V1–V13; `evaluatePublicationGate` refuses publish without verifiers.

## Source verification

- `src/farmbench/validity/metamorphic.ts#runMetamorphicSuite` (line 234) enumerates 12 required relation families; `runExecutedMetamorphicSuite` runs seeded variants; `metamorphicCoverage` reports missing/duplicates.
- `src/farmbench/validity/nightly-harness.ts#runNightlyHarness` uses `canonicalHash`-derived deterministic harness seeds (mulberry32), 20,000 default examples, double-run hash equality for driver determinism, exploit margin samples, metamorphic failures, end-to-end create/advance/score checks.
- `src/farmbench/validity/gates.ts#evaluateValidityGates` (line 566) evaluates V1–V9 and conditionally V10–V12; `STRICT_RELEASE_GATE_IDS` adds V13 for strict release.
- `src/farmbench/validity/calibration.ts#evaluateCalibrationBands` (line 1361) and `CALIBRATION_ACCEPTANCE_BLOCKERS` expose the three published blockers (`market-analyst-accuracy`, `market-analyst-bias`, `waterlogging-onset`).
- Version pins: `src/farmbench/version.ts` → `VERSION = 0.1.1`, `ENGINE_VERSION = 0.1.1`, `SCHEMA_VERSION = 1`; `SCORING_POLICY_VERSION = 'farmbench-scoring-v4'`.
- Reference artifacts: `docs/reference/scripted-year-baseline.json` (`schemaVersion: 2`), `tests/golden/canary-hashes.ts`, `tests/golden/noop-run.test.ts`.

## Runtime probes and test results

### Metamorphic suite

- `runMetamorphicSuite()`: 12/12 pass.
- `runExecutedMetamorphicSuite({seeds: 4})`: pass; every relation has `seeds = 4`.
- `metamorphicCoverage()`: `{enumerated: 12, missing: [], duplicates: [], covered: true}`.

### Nightly harness

| Run | Examples | Drivers | Result |
|---|---|---|---|
| `bun run validity:gates -- --nightly --examples 200 --driver-samples 1` | 200 | 10 (`apiary_season_loop`, `aquaculture_year`, `cash_out`, `custom_hire_year`, `dairy_day_loop`, `malting_contract_year`, `noop_loop`, `null`, `risk_first_insurance`, `tenant_farmer`) | `blocked: false`; every driver `deterministic: true, inBand: true`; reportHash `8a186349dc1a5108a387c31f8f38c18a3abcede924f5094c85224f980c715581` |
| Direct `runNightlyHarness({examples: 20000, driverSamples: 1, driverIds: ['noop_loop']})` | 20,000 (published nightly count) | 1 | `blocked: false`; 0 example/metamorphic/end-to-end failures; 0 exploit violations; driver `deterministic: true, inBand: true`; reportHash `62076ddff48edea27247780e1ca65dd149e5cdb9fb7887a06a0c57a9df3ab737`; seedSetHash `5ae0428835e99e5858ad794d0c7fb74be10f91b88ccf0864e266edf160078de4` |

### Ruleset parity

`checkRulesetParity({seed:'1', ticks:4})` → `pass: true`, `realismDomainsActive: true`, `hashIdentical: true`, `navIdentical: true`. Projected-realism and standard control states had identical hashes after 4 ticks.

### Golden no-op canary — **FAIL**

`bun test tests/golden/noop-run.test.ts` fails at the catalog pin:

- expected `NOOP_GOLDEN_CATALOG_HASH = b4a67a867d8ba0fd552466c8f668b0b07857569410a51fb4d1d1df0ca04d39ac`
- received current `catalogHash = 052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822`
- current `createRun({seed:'farmbench-noop-golden-v1'})` initial state hash = `7d45635952e4a4666270c0773cdef65dcf1c519a1f819eed7c4bf4c5a5cd4a54` (canary expects `883d2ef4dcd06349aae6dfd130a9667f43a837f93d1f1051f6fdf4423e7be0ff`). The test aborts at the catalog-pin assertion, so the 24-tick chain was not re-run.

The audit did **not** regenerate the canary (per the prompt's scope guardrail). See F1.

### Reference-year baseline — stale (not re-run)

`docs/reference/scripted-year-baseline.json` records seed `1` opening NAV `35,110,638`; current `snapshot(createRun({seed:'1'})).navCents` is `22,137,700`. A full `reference:check` (365-day scripted year) was `not-run` in this pass because 1 m agronomy ticks are ~5–9 s and the full year is ~1,460 ticks. The opening-NAV disagreement alone confirms the committed reference artifact no longer matches the current engine; see F2.

### Full `validity:gates --self-check`

`not-run` to completion: the self-check invokes `runPerformanceProfile` (11 unscripted provider-day samples); it exceeded the audit window and was interrupted. `tests/unit/validity/validity-gates.test.ts` was also started but not completed because its first test runs three full 1,460-tick scripted years; it was interrupted. The targeted pieces those commands wrap (metamorphic, nightly, ruleset parity) were run separately above.

## Conclusion

The executable harnesses (metamorphic, nightly, ruleset parity) pass and match their published gates. Publication evidence is blocked by the stale golden canary and stale reference baseline; do not regenerate fixtures to hide the divergence.
