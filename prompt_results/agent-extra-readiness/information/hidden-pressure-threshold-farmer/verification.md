# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, with
fixed-seed (`--seed 1`) probes through the dispatcher plus source tracing.
Evidence classes: `source-verified`, `engine-probed`, `dispatcher-probed`.

## Design documents read

- `README.md`
- `lat.md/precision-agronomy.md` — `#Pest pressure`, `#Vertebrate pests`,
  `#Vertebrate pests#Seeded pressure`, `#Beneficial insects`,
  `#Reachability and shared authorities`
- `lat.md/design-decisions.md` — `#Determinism first`, `#Comparability
  contracts`, `#Evidence over claims`
- supporting non-test docs opened for context: `lat.md/architecture.md`,
  `lat.md/simulation.md`, `lat.md/state-model.md`, `lat.md/tool-catalog.md`.

(No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` files were
read; `lat.md/tests/*` exists but was excluded as instructed.)

## Source symbol anchors and live callers

| Anchor | File | Symbol | Live callers (excluding tests) |
|---|---|---|---|
| `wildlifePressure` | `src/farmbench/engine/wildlife.ts:239` | yes | `wildlifeObservation` (`:278`), `wildlifeFieldFactor` (`:595`), `get_wildlife_status` (`tools/registry/wildlife.ts:208`, leak — F-01) |
| `wildlifeObservation` | `src/farmbench/engine/wildlife.ts:278` | yes | `scout_wildlife` (`tools/registry/wildlife.ts:60`) |
| `economicThresholdPressure` | `src/farmbench/engine/pests.ts:1146` | yes | `pestTreatmentDecision` (`pests.ts:1122`), `economicThresholdForSpecies` (`wildlife.ts:419`) |
| `RNG_STREAMS` | `src/farmbench/core/rng.ts:8` | yes | `uniform` (`rng.ts:100`), `prefixBytes`; `'wildlife'` at line 74, index 65 of 79 |
| `scout_wildlife` | `src/farmbench/tools/registry/wildlife.ts:31` | yes (in `wildlifeToolEntries`) | `wildlifeToolEntries` spread into `src/farmbench/tools/registry.ts:156` |
| `install_wildlife_control` | `src/farmbench/tools/registry/wildlife.ts:134` | yes | `wildlifeToolEntries` |
| `get_wildlife_status` | `src/farmbench/tools/registry/wildlife.ts:183` | yes | `wildlifeToolEntries` |
| `wildlifeFieldFactor` | `src/farmbench/engine/wildlife.ts:595` | yes | `agronomy.ts:1777`, `:2275`; `tools/registry/wildlife.ts:219`; `observe-alerts.ts:4586` |
| `wildlifeTreatmentDecision` | `src/farmbench/engine/wildlife.ts:434` | yes | `installWildlifeControl` (`:787`), `get_wildlife_status` (`:234`) |
| `economicThresholdForSpecies` | `src/farmbench/engine/wildlife.ts:411` | yes | `wildlifeFieldFactor` (`:613`), `wildlifeTreatmentDecision` (`:470`), `observe.ts:893` |
| `wildlifeAlerts` | `src/farmbench/engine/wildlife.ts:920` | yes | `observe-views.ts:7604` |
| `recordWildlifeObservation` | `src/farmbench/engine/wildlife.ts:862` | yes | `scout_wildlife` (`:66`) |
| `wildlifeVulnerableOnDay` | `src/farmbench/engine/wildlife.ts:577` | yes | `wildlifeFieldFactor` (`:609`), `observe-alerts.ts:4530` |
| `wildlifeDamageRemainingForSpecies` | `src/farmbench/engine/wildlife.ts:501` | yes | `wildlifeFieldFactor` (`:615`), `crop-completion-harvest.ts:1309`, `crop-zone-commit.ts:544`, `observe-alerts.ts:4469` |
| `wildlifeControlCatalogue` | `src/farmbench/engine/wildlife.ts:208` | yes | `installWildlifeControl` data (`:853`); observation builds the same catalogue inline in `observe.ts:870` |

No cited symbol in the prompt is missing, and no named wildlife helper is
callerless.

## Probes (all fixed seed `1`)

| Probe | What it shows | Output |
|---|---|---|
| `probe-01-stream-isolation.seed1.ts` | `wildlife` stream is unique/isolated; pressure reproducible; seed/year/field addressed | `probe-01-stream-isolation.seed1.out` |
| `probe-02-noise-hidden.seed1.ts` | noise ≤ 0.25, zero truth stays zero, scout turns on the seam, fresh status shows the noisy value only | `probe-02-noise-hidden.seed1.out` |
| `probe-03-dispatcher-loop.seed1.ts` | scout/status/install/refuse/duplicate/ledger/cash/damage-factor/alert loop | `probe-03-dispatcher-loop.seed1.out` |
| `probe-04-leak-stale.seed1.ts` | stale sighting → `observedPressure: null` **but** recommendations from raw hidden draw (F-01/F-02) | `probe-04-leak-stale.seed1.out` |
| `probe-05-threshold-settlement.seed1.ts` | thresholds flip treatment; threshold floor zeroes sub-threshold damage; quality path scales with the factor | `probe-05-threshold-settlement.seed1.out` |
| `probe-06-determinism.seed1.ts` | seed 1 replay identical; seed 2 diverges | `probe-06-determinism.seed1.out` |
| `probe-07-observation-surface.seed1.ts` | observation tail nulls stale pressure but still publishes hidden-truth `fieldFactor`; `get_scouting_history` omits wildlife | `probe-07-observation-surface.seed1.out` |
| `probe-08-seam-activation.seed1.ts` | advisoryOnly install creates the seam on an unscouted field; `activationNotice` only after the seam | `probe-08-seam-activation.seed1.out` |

All probes build a valid `CropStand` via `createCropStand` and patch the session
clock to a fixed day (110/120/145/300) because the opening state is bare and the
public planting path needs machinery/seed purchases outside this lens; this is
recorded per probe.

## Committed tests run

- `bun test tests/unit/engine/wildlife.test.ts tests/unit/engine/p1-wildlife-pressure.test.ts`
  → 13 pass, 0 fail.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/precision-agronomy.md#Pest pressure` | yes |
| `lat.md/precision-agronomy.md#Vertebrate pests` | yes |
| `lat.md/design-decisions.md#Determinism first` | yes |

## 365-day limitation

A full 365-day dispatcher year is impractical in this environment: the committed
`realism/bench/bench.json` reports `totalMs: 2407857.72` for the seed-1
full-year run (1,460 ticks, p95 6.27 s/tick). Year-scale evidence therefore
relies on:

1. the committed seed-1 full-year artifact `realism/bench/bench.json` (seed
   `"1"`, 1460 ticks, `finalStateHash:
   a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`, which
   establishes seed-1 replay stability and contains no wildlife breakdown);
2. source tracing of the settlement path (`agronomy.ts:1777/2275`); and
3. short fixed-seed dispatcher/engine probes at day 110/120/145/300.

The 365-day end-to-end harvest round trip for this lens was therefore **not
executed**; that is the main residual gap in
[08-evidence-settlement.md](08-evidence-settlement.md).
