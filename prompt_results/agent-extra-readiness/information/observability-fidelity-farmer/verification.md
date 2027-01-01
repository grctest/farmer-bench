# Verification — observability-fidelity farmer

Re-derived on 2026-12-29 from the current `src/` and `lat.md/` tree.

## Evidence classes

| Class | Meaning | Where |
|---|---|---|
| `runtime-probed (seed 1)` | An observed result from a fixed-seed dispatcher/helper probe whose script and output are checked in. | `probes/*.ts` + `probes/*.out` |
| `source-verified` | A file/symbol trace of the live caller chain, with no runtime probe. | citations in this report |
| `committed reference (seed 1)` | A checked-in seed-1 artifact produced by the repository's own reference tooling. | `docs/reference/scripted-year-baseline.json` |

## Environment limitation: full 365-day dispatcher seasons were not re-run

A full 365-day season through the dispatcher costs roughly 10 s or more per
simulated day in this environment (~60+ minutes per year; seeded BLAKE2b draws
and the 1 m raster grid dominate). Per the task instruction, this report does
not run a full live year. Instead it uses:

- **One-day identical-action round trip** at all four fidelity levels
  (`probes/probe-03-round-trip.seed1.ts` and
  `probes/probe-04-settlement.seed1.ts`).
- **Baseline observation and prompt probes** at day 1
  (`probes/probe-01-baseline-and-prompt.seed1.ts`).
- **Tool-payload parity probes** (`probes/probe-02-tool-payloads.seed1.ts`).
- **Alert and dependent-view omission probe**
  (`probes/probe-05-alerts-and-dependent-views.seed1.ts`).
- **Noise-magnitude unit probe** (`probes/probe-06-noise-magnitudes.seed1.ts`).
- **Fidelity persistence probe**
  (`probes/probe-07-fidelity-persistence.seed1.ts`).
- **Year-scale reference** — the committed
  `docs/reference/scripted-year-baseline.json` seed-1 row:
  `outcome: completed`, `openingNavCents: 35110638`,
  `terminalNavCents: 12064668`, `profitCents: -23045970`,
  `harvestedCropLots: 0`,
  `finalHash: 362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`.
  It is a full-fidelity run only, so it cannot by itself prove fidelity parity
  across levels for a full year; the engine source trace plus the one-day
  parity probes cover that guarantee instead.

## Probes run

| Probe (`probes/`) | Purpose | Key observed result |
|---|---|---|
| `probe-01-baseline-and-prompt.seed1.ts` | Baseline hash, observation transform, prompt build at all levels | Baseline state hash `779448e9…`; applyObservability leaves raw JSON unchanged; all four state hashes after prompts equal `05f4e207…`; prompt carries `"level"` and `"reportKey"` for non-full levels |
| `probe-02-tool-payloads.seed1.ts` | Compare 9 read tools across levels | All 9 read payloads differ from `full` at every non-full level and carry an `observability` block; state hash stays `05f4e207…`; noisy soil water 134.44 (`get_observation`) vs 147.75 (`get_field_status`); herd health 97.9 vs 98.82 |
| `probe-03-round-trip.seed1.ts` | Identical mutations + one simulated day at each level | Identical `hashAfterMutation` (`b6d21f30…`), `finalStateHash` (`1ce4cfbf…`), `navCents` (22,053,421) and write-tool data hashes across all four levels; zero observability blocks in write payloads |
| `probe-04-settlement.seed1.ts` | One-day `noop_loop` lifecycle driver at each level | Same `finalHash` (`23f7d9e4…`), `navCents` (22,053,421), `cashCents` (9,859,347), outcome `completed`, ticks 4 |
| `probe-05-alerts-and-dependent-views.seed1.ts` | Alert omission + dependent views | Seed 1 missing drops 6 alerts and records 1 unobservable critical alert; with forced seed `probe-seed-3`, `fieldsShown: []`/`herdsShown: []` while `weather`, `diversified`, `welfareCertification`, `poultryNextActions`, `speciesChoreView`, `v6`, `alerts`, `settlementBasis` still mention `F-001`/`H-001`; alert `reserve:feed:H-001` remains |
| `probe-06-noise-magnitudes.seed1.ts` | Noise units on read-tool projection | `healthPct: 100` ranges **−199.74 … 399.74** over 2,000 seeds; `soilTemperatureC: 20` ranges **0.02 … 39.98**; expected ±3 points and ±1 °C |
| `probe-07-fidelity-persistence.seed1.ts` | Provenance seam round trip | Live provenance `noisy`; `state.runConfig.observability` `full`; after JSON round trip provenance `full`; session created from reloaded state `full` |

## Source-symbol anchors checked

| Anchor | Live caller chain / result |
|---|---|
| `src/farmbench/runner/observability.ts#applyObservability` | `providers/prompt.ts#buildDayPrompt` (line 554), `runner/dispatcher-transcript.ts#observationWithSessionContext` (line 364), `runner/play.ts` (line 180). Transform is pure: returns `full` unchanged, otherwise spread copies. |
| `src/farmbench/runner/observability.ts#applyAgentObservability` | `runner/dispatcher-transcript.ts#observationWithSessionContext` (line 345) for every non-`get_observation` read-only tool; applied after handlers in `runner/dispatcher.ts#invokeTool`. |
| `src/farmbench/runner/observability.ts#observabilityReportKey` | Used only inside `observability.ts` (lines 229, 473, 637) and tests; no results/manifest/leaderboard consumer. |
| `src/farmbench/runner/observability.ts#OBSERVABILITY_LEVELS` | Four levels (`full|noisy|delayed|missing`); `parseObservabilityLevel` validates session options; CLI passes it through. |
| `src/farmbench/engine/observe.ts#buildObservation` | Called by `tools/registry/observe.ts#observeToolEntries` (`get_observation`), `runner/play.ts`, `runner/delegation.ts`, `validity/performance.ts`; has no observability/fidelity option. |
| `src/farmbench/engine/observe.ts#cachedObservation` | Single live caller: `providers/prompt.ts#buildDayPrompt` (line 537). |
| `src/farmbench/providers/prompt.ts#buildDayPrompt` | Called by `providers/session.ts#runProviderDay`; applies fidelity after observation build and publishes level-only window fields. |
| `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` | Called by `runner/dispatcher.ts#invokeTool` (line 1086); applies observability to read-only tool data only. |
| `src/farmbench/runner/dispatcher.ts#createSession` | Reads `options.observability` or `state.runConfig.observability` (lines 515–518); session boot also enables market rhythm on the state. |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | Live callers: `tools/registry.ts` (lines 450, 785), `tools/registry/schema-extras.ts` (line 23), `tools/registry/inputs.ts` (line 63); no fidelity input. |
| `src/farmbench/validity/exploits.ts#runAdvancedSystemsExploitChecks` | Called by `scripts/validity-gates.ts#runSelfCheck` (line 379) and `collectDominanceEvidence`; observability neutrality input defaults to two `false` booleans. |

## Design docs resolved

| Reference | Resolved |
|---|---|
| `lat.md/providers.md#Fidelity and perturbation` | yes |
| `lat.md/tools.md#Observations` | yes |
| `lat.md/runner-internals.md#Turn transcripts` | yes |
| `lat.md/runner-internals.md#Observation and result caching` | yes |
| `lat.md/information-programs.md#Information, programs, and insurance` | yes |
| `lat.md/validity.md#Independent verifiers` | yes |
| `lat.md/scoring.md#Rankability and validity gates` | yes |
| `lat.md/invariants.md#Advanced systems` | yes |
| `lat.md/tool-domains.md#Schema fallbacks` | yes |
| `README.md` | yes |

## Summary

- Probes executed: 7; all outputs under `probes/`.
- Full-year live season: **not run** (see limitation).
- Source anchors with live callers: all checked; one published helper
  (`observabilityReportKey`) has no consumer outside the observation payload.
- Most material failures: H1 (noise units), H2 (missing dependent views),
  H3 (fidelity edits read-tool payloads), M1 (self-attested neutrality check),
  M2 (persistence loses observability).

---

## Implementation verification (2026-12-30)

Re-run after implementing H1/H2/H3/M1/M2/M3/M4/L1/L2 against the current tree.
The original audit probes above remain untouched; the results below are fresh.

### Targeted tests

| Command | Result |
|---|---|
| `bun test tests/unit/runner/observability-fidelity-contracts.test.ts` | **8 pass, 0 fail** (new regression suite: cross-tool noisy parity, metric bands, missing dangling-reference removal, no metadata / state invariance, identical-write state parity, real neutrality probe, persistence for all four levels, knobs + `missing` catalog) |
| `bun test tests/unit/runner/agent-surface.test.ts -t "partial-observability levels"` | **9 pass, 0 fail** |
| `bun test tests/unit/runner/observability-zone-parity.test.ts tests/unit/core/canonical.test.ts` | **12 pass, 0 fail** |
| `bun test tests/unit/runner/drivers-scenarios-competitors.test.ts` | **6 pass, 0 fail** (catalog now publishes `full, noisy, delayed, missing`) |
| `bun test tests/unit/validity/g2-integration.test.ts -t "frontier probes"` | **1 pass, 0 fail** |
| `bun test tests/unit/runner/f2-runtime-observability.test.ts -t "run manifests persist labels"` | **1 pass, 0 fail** |
| `bun test tests/unit/persistence/run-manifest.test.ts` | **4 pass, 0 fail** |
| `bun test tests/unit/p0-canonical-persistence.test.ts` | 7 pass, 1 pre-existing failure (`diesel has no quoted base price`) |
| `bun test tests/unit/providers/provider-observability.test.ts` | 3 pass, 1 pre-existing failure (`diseasePenalties` range error during tick) |
| `bun test tests/unit/engine/enh-wave-a-explain-pest-labels.test.ts tests/unit/providers/provider-contract.test.ts` | 22 pass, 1 pre-existing timeout (`tiny window` test, 19.5 s > 5 s default) |
| `bun test tests/unit/runner/agent-surface.test.ts` | 14 pass, 2 pre-existing failures (multi-seed fuzzing `carryoverObservation` invalid day; enterprise tool gating `TOOL_NOT_AVAILABLE` vs `PHASE_NOT_ALLOWED`) |
| `bunx biome check <17 touched files>` | **0 errors**; 4 pre-existing console warnings in CLI files |
| `bun run lat check` | 255 pre-existing repository errors (mostly missing `lat.md/tests/*` sections); filtered output has **no errors in the touched `lat.md` files** and no `@lat` tag in the new test |
| `bun run types` | **environment-limited**: timed out / terminated after 240 s with no output; scoped `tsc` attempt also exceeded 180 s. Not a pass/fail verdict. |

### Probe re-runs (fixed seed, short form)

| Probe | Observed result after fix |
|---|---|
| `bun probe-01-baseline-and-prompt.seed1.ts` | `rawObservationUnchanged: true`; all four levels distinct prompt hashes; `stateHashAfterPrompt` identical across levels; `reportKeyLength: null`; `windowObservability` set per level. |
| `bun probe-02-tool-payloads.seed1.ts` | All nine read tools `hasObservability: false` at all levels; noisy `get_observation` and `get_field_status` both publish `soilWaterMm 137.63`; canonical state hash unchanged after reads. |
| `bun probe-03-round-trip.seed1.ts` | Identical `bootHash`, `hashAfterMutation`, write-tool `dataHash` and `finalStateHash` across all four levels; zero observability blocks in write payloads. |
| `bun probe-04-settlement.seed1.ts` | One shared `finalHash` (`edbc3d94…`), `navCents` 22,137,490 and `cashCents` 9,943,702 at all four levels; `runConfigObservability` reports the requested level. |
| `bun probe-05-alerts-and-dependent-views.seed1.ts` | `probe-seed-3` missing view: `fieldsShown: []`, `herdsShown: []`, `stillMentioningF001: []`, `stillMentioningH001: []`, `alertsStillMentioningH001: []`. |
| `bun probe-06-noise-magnitudes.seed1.ts` | `healthPct` 100 → range **97..100** (clamped); `soilTemperatureC` 20 → range **19..21**. |
| `bun probe-07-fidelity-persistence.seed1.ts` | `reloadedObservability: "noisy"`; `sessionObservabilityAfterReload: "noisy"`; `seamSerialized: true`. |

### Artifact comparability note

Adding the `missing` observability entry to
`src/farmbench/catalog/data/run-modes/modes.json` changes the catalog bundle
hash. `tests/golden/canary-hashes.ts#NOOP_GOLDEN_CATALOG_HASH` is therefore
stale and was not regenerated (per task instructions). Full-fidelity run state
and settlement hashes are unchanged; noisy prompt/tool values changed
deterministically because the metric-scoped draw keys are now shared.
