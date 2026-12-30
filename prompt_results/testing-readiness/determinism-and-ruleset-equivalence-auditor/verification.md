# Verification

Re-run on 2026-12-28 against HEAD `412ab859d65ce51726a7d079937577f6f7ede4d6`. Environment: Bun 1.5.0, Linux x64, no live model provider. Evidence classes per [README.md](README.md).

## Probe commands and observations

| # | Probe | Command (probe script in `/tmp`) | Key observed result |
|---|---|---|---|
| 1 | Replay baseline | `bun /tmp/det_probe_core.ts replay 1 4` | catalogHash `052868c4…`; initial `779448e9…`; ticks `a0803e0b…`, `6435aca6…`, `feed4cf4…`, `f18a34a8…`; final clock day 2 morning |
| 2 | Locale/timezone replay | same, under `LC_ALL=tr_TR.UTF-8 TZ=Europe/Istanbul` and `LC_ALL=de_DE.UTF-8 TZ=Asia/Tokyo` | identical hashes and final snapshot hash `f18a34a8…` |
| 3 | Stream isolation | `bun /tmp/det_probe_core.ts rng` | 79 streams; perturbed weather/grid/herd/market draws did not change re-read weather/markets/livestock draws; 3 distinct values at same coordinate |
| 4 | Canonical hashing | `bun /tmp/det_probe_core.ts canonical` | insertion-order/`-0`/non-ASCII digests equal (`d740cb07…`); stringify `{"Z":2,"a":3,"Ä":1,"ä":4,"Б":6,"б":5}` |
| 5 | Call-pattern invariance | `bun /tmp/det_probe_callpattern.ts` | 4 patterns (no-callid, callids, batched, reused-callid) all ended at `aeadc386…`, clock evening day 1 tick 2 |
| 6 | Ruleset contract | `bun /tmp/det_probe_contracts.ts` + `/tmp/det_probe_legacy.ts` | `resolveRunConfig` → `realism_v1`; bad ruleset/livestock rejected; ruleset-omitted physics identical; whole-`runConfig` omitted diverges (header default) |
| 7 | System order | `bun /tmp/det_probe_core.ts system-order` | 16-slot canonical order; assembled 12; missing/extra/out-of-order/duplicate all throw |
| 8 | Season seeds | `bun /tmp/det_probe_core.ts season` + tr_TR/de_DE runs | mismatch and length rejected; 12 planned attempts; `1:replicate:2`; fingerprint `b2942628…` stable across locales |
| 9 | Metamorphic | `bun /tmp/det_probe_core.ts metamorphic` | 12/12 pass plain and seeded; coverage complete |
| 10 | Nightly (published count) + parity | `bun /tmp/det_probe_gates.ts` | 20,000 examples `blocked:false`; parity `pass:true`; reportHash `62076ddf…` |
| 11 | Nightly CLI smoke | `bun run validity:gates -- --nightly --examples 200 --driver-samples 1` | `blocked:false`; 10/10 drivers deterministic & in band; reportHash `8a186349…` |
| 12 | Archive root | `bun /tmp/det_probe_archive.ts` | stable root `c9658c9c…`; `verifyRunArchiveManifest` true |
| 13 | Golden canary | `bun test tests/golden/noop-run.test.ts` | **FAIL**: expected catalog `b4a67a86…`, got `052868c4…` |
| 14 | Core/unit suite | `bun test tests/golden/core.test.ts tests/unit/consequence-single-mode-determinism.test.ts tests/unit/core/canonical.test.ts tests/unit/core/rng-distributions.test.ts tests/unit/season/manager.test.ts tests/unit/w1-run-config-detail.test.ts` | 34 pass / 0 fail |
| 15 | Golden state hash | `bun -e` createRun for `farmbench-noop-golden-v1` | initial `7d456359…` vs canary `883d2ef4…` |

## Recorded hashes

- catalogHash: `052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822`
- seed `1` initial state hash: `779448e90f04d10decbd77c376e4690f19b99fd2740c07cf261ab5923f7b1517`
- seed `1` 4-tick final state hash: `f18a34a818f8f868079204c8b19207f3327b9f78609896cfe52be090a8a04291`
- call-pattern final hash: `aeadc386eb9256923f05992f3d28420efca032a6a68e90b2b6edf760c98102be`
- canonical sample hash: `d740cb0782b8244dcad47cbd282f8fbe10c3b1d8e27e1b55d19d27dc48c53772`
- season seed-set fingerprint: `b29426284ca5c31b8b2491299d5e4d75b983e1ec41c2066e2b825581dbc8f95f`
- archive root: `c9658c9c28b840d7d4007ea510b05ab3e7cc9eca40bccadd270b8bfcbe45ddb0`
- nightly reportHash (20k examples): `62076ddff48edea27247780e1ca65dd149e5cdb9fb7887a06a0c57a9df3ab737`
- nightly seedSetHash: `5ae0428835e99e5858ad794d0c7fb74be10f91b88ccf0864e266edf160078de4`
- golden expected catalog hash: `b4a67a867d8ba0fd552466c8f668b0b07857569410a51fb4d1d1df0ca04d39ac`
- version pins: `VERSION 0.1.1`, `ENGINE_VERSION 0.1.1`, `SCHEMA_VERSION 1`, `SCORING_POLICY_VERSION farmbench-scoring-v4`

## Source symbol anchors

| Anchor | Line | Present |
|---|---|---|
| `src/farmbench/core/rng.ts#RNG_STREAMS` | 8 | yes |
| `src/farmbench/core/rng.ts#uniform` | 100 | yes |
| `src/farmbench/core/rng.ts#rngPhaseCoordinate` | 111 | yes |
| `src/farmbench/core/canonical.ts#canonicalHash` | 68 | yes |
| `src/farmbench/core/canonical.ts#compareCodeUnits` | 280 | yes |
| `src/farmbench/engine/state/canonical.ts#toCanonical` | 18 | yes |
| `src/farmbench/engine/state/model-canonical.ts#hashModel` | 65 | yes |
| `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` | 26 | yes |
| `src/farmbench/engine/tick.ts#runTick` | 83 | yes |
| `src/farmbench/engine/tick.ts#assertSameSystemSet` | 132 | yes |
| `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS` | 85 | yes |
| `src/farmbench/engine/run-config.ts#resolveSpatialConfig` | 115 | yes |
| `src/farmbench/engine/run-config.ts#resolveRunConfig` | 205 | yes |
| `src/farmbench/engine/systems.ts#standardSystemNames` | 210 | yes |
| `src/farmbench/engine/systems.ts#createStandardSystems` | 231 | yes |
| `src/farmbench/season/manager.ts#planSeasonAttempts` | 124 | yes |
| `src/farmbench/season/manager.ts#effectiveSeedFor` | 164 | yes |
| `src/farmbench/season/manager.ts#assertCommonSeasonSeedSet` | 173 | yes |
| `src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH` | 1238 | yes |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | 1408 | yes |
| `src/farmbench/persistence/archive.ts#buildRunArchive` | 140 | yes |
| `src/farmbench/validity/metamorphic.ts#runMetamorphicSuite` | 234 | yes |
| `src/farmbench/validity/nightly-harness.ts#runNightlyHarness` | 264 | yes |
| `src/farmbench/validity/gates.ts#evaluateValidityGates` | 566 | yes |
| `src/farmbench/validity/calibration.ts#evaluateCalibrationBands` | 1361 | yes |
| `src/farmbench/engine/verification.ts` | file | yes |
| `src/farmbench/version.ts#ENGINE_VERSION` | 6 | yes |

## `lat.md` references checked

`lat.md/simulation.md`, `lat.md/architecture.md`, `lat.md/state-model.md`, `lat.md/provenance-integrity.md`, `lat.md/scoring.md`, `lat.md/season-workflows.md`, `lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/catalog.md`, `lat.md/catalog-domains.md` — all present and heading anchors resolved.

## Not run / interrupted

- Full `validity:gates --self-check` — `runPerformanceProfile` takes 11 provider-day samples and exceeded the audit window; interrupted.
- `tests/unit/validity/validity-gates.test.ts` — first test runs three full 1,460-tick scripted years; interrupted.
- `reference:check` — full 365-day scripted year; not run (opening-NAV drift confirmed directly instead).
- No live model provider was invoked.
