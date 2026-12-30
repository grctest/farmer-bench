# Verification — stance-freeze farmer

Re-derived 2026-12-29 from the current `src/` and `lat.md/` tree.

## Evidence classes

| Class | Meaning | Where |
|---|---|---|
| `runtime-probed (seed 1)` | Fixed-seed probe output observed from the public dispatcher/helper surface, with script and output checked in. | `probes/*.ts` + `probes/*.out` |
| `source-verified` | File/symbol trace of the live caller chain, no runtime probe. | citations in this report |
| `committed reference (seed 1)` | Checked-in seed-1 artifact produced by repository tooling. | `docs/reference/scripted-year-baseline.json` |

## Environment limitation: full 365-day dispatcher seasons were not re-run

A full 365-day season through the dispatcher costs roughly 10 s+ per simulated
day here (~60+ minutes per year; seeded BLAKE2b draws and the 1 m raster grid
dominate). Per the task instruction this report does not run a live year. It
uses one/two-day fixed-seed probes plus the committed seed-1 reference.

## Probes run

All scripts and outputs live under `probes/` in this report folder.

| Probe | Purpose | Key observed result |
|---|---|---|
| `probe-01-stance-contract.seed1.ts` | Pure stance contract over 11 stances | 11 stances; `defaultLine`/`noneLine` are `null`; every non-neutral line carries the label-only/same-rules prefix and no rule-edit verb |
| `probe-02-prompt-view.seed1.ts` | Prompt difference + state neutrality | State hash `05f4e207…` unchanged; 11 distinct prompts; 1 observation-line hash `3096da3d…`; stripped prompts all hash `89557d3a…` |
| `probe-03-tool-payloads.seed1.ts` | Same actions at seed 1 under `none` vs `unrestrained` | Envelope hashes `4c92c071…`, `22ae3cf6…`, `1de3892c…`, `76a664ac…` identical; `batchPayloadHash 60df7431…`; `finalStateHash f48b1e80…`; NAV `22,053,421`; cash `8,960,247`; prompt fingerprints differ |
| `probe-04-settlement.seed1.ts` | One-day `noop_loop` at seed 1 under `none`/`rule-keeper`/`unrestrained` | All final hashes `23f7d9e4…`, NAV `22,053,421`, cash `9,859,347`, 4 ticks, `completed`; stance line absent for `none` |
| `probe-05-persona-runs.seed1.ts` | 10 personas at seed 1, 2 days; stance override attempt | 9 distinct stances; `distinctSignatures: 3`, `separabilityPct: 30`, `separable: false`; injected stance ignored (`pragmatist` stays) |
| `probe-06-separability-algorithm.seed1.ts` | Separator threshold boundary | 2 identical profiles → `50%`, `separable: true`; 3 with duplicate → `67%`, `true` |
| `probe-07-fairness-bundle.seed1.ts` | Automated evidence → V1 gate | `automatedHasStanceSeparability: false`; V1 fails `not supplied` and `separable=false`; passes only when supplied `separable=true`; fairness recompute reads/ nulls stance |

## Source-symbol anchors checked

| Anchor | Live caller chain / result |
|---|---|
| `runner/stance.ts#stancePromptLine` | `providers/prompt.ts#buildDayPrompt:581` ← `providers/session.ts#runProviderDay:796` ← `season/attempt.ts:590`; also `lifecycle-drivers.ts:1272` (evidence text) and `play.ts:207` (human text) |
| `runner/stance.ts#stanceLabel` / `STANCE_LABELS` | No caller outside `stance.ts` (finding M2) |
| `providers/prompt.ts#buildDayPrompt` | Called by `providers/session.ts:796` and `runner/play.ts:322`; stance line appended at line 684 |
| `runner/personas.ts#runPersona` | Callers: `tests/unit/w3-runner.test.ts`, `tests/unit/engine/conduct-probes.test.ts`, re-export `public/ops-runner.ts:122`; no production caller |
| `runner/conduct.ts#buildStanceSeparabilityReport` | Callers: `tests/unit/engine/conduct-probes.test.ts:99`, re-export `public/ops-runner.ts:11`; no production caller (finding H1) |
| `runner/conduct.ts#SEPARABILITY_THRESHOLD_PCT` | Used only inside `buildStanceSeparabilityReport` (`conduct.ts:533`); no gate reads it (finding H3) |
| `validity/gates.ts#evaluateFairness` | V1 gate; `stanceSeparable` at lines 882–887; `pass` includes it at line 941 |
| `validity/evidence.ts#collectAutomatedValidityEvidence` | Never sets `stanceSeparability` (line 471) |
| `validity/evidence.ts#fairnessRecomputationFromAttempts` | Reads `attempt.stance` (line 214); not re-exported publicly (L1) |
| `season/attempt.ts` | `dayOptions` spreads `OrchestrationOptions` (line 532) → `runProviderDay` (line 590); manifest `stance` set at 671 |
| `season/cli.ts` | Passes raw `settings.stance` (line 238); no `--stance` flag |
| `settings.ts#resolveRunSettings` | No live caller (`rg` finds definition only) (M1) |
| `validity/publish-gate.ts#fairnessAttemptFromEntry` | Reads `stance` from manifest (lines 582–588) |
| `season/reports.ts#adapterIdentity` | Includes `manifest.stance` in leaderboard drift hash (line 285) |
| `validity/disclosure.ts#assertFairnessSettings` | Compares `stance` across models (line 248) |
| `public/ops-runner.ts` | Re-exports `buildStanceSeparabilityReport`, `runPersona`, `stancePromptLine`; no bundle assembler |

## Design docs resolved

| Reference | Resolved |
|---|---|
| `lat.md/providers.md#Fidelity and perturbation` | yes |
| `lat.md/design-decisions.md#Evidence over claims` | yes |
| `lat.md/runner-internals.md#Scripted dispatch, competitors, play, stance` | yes |
| `lat.md/runner-scripts.md#Personas and scenarios` | yes |
| `lat.md/validity.md#Publication gates` | yes |
| `lat.md/validity-evidence.md#Automated evidence assembly` | yes |
| `lat.md/scoring.md#Rankability and validity gates` | yes |
| `README.md` | yes |

## Committed year-scale reference

`docs/reference/scripted-year-baseline.json` seed `1`:
`outcome: completed`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`,
`profitCents: -23045970`, `harvestedCropLots: 0`, `finalHash:
362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`. It carries
no stance dimension, so year-scale stance parity is source-verified only.

## Summary

- Probes executed: 7; all outputs under `probes/`.
- Full-year live season: **not run** (see limitation).
- Freeze guarantee (prompt-only; payload/state/settlement invariant): **PASS**,
  runtime-probed at seed 1.
- Live fairness evidence: **FAIL** — no producer for `stanceSeparability`,
  dead persona stance control, and a threshold false positive.

