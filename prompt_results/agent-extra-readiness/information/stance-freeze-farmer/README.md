# Stance-freeze farmer — readiness audit index

Scope: one narrow systems lens — **does a prompt-only stance/conduct label change fairness evidence but never tool payloads or settlement?** The audit drives the public `runPersona` harness at `--seed 1` across the nine stances, computes separability through the public ops runner, inspects the assembled fairness/evidence bundle, and drives identical dispatcher tool sequences under different stance labels. It does not audit broad farm profitability, provider retries/timeouts, or farm home life/succession. The settlement freeze holds; the evidence half of the contract does **not**: separability is computed only in a unit test, is never consumed by a fairness gate, and is absent from every published evidence bundle.

## Probe setup

All results below are from actual runs. Environment used for every command: `export PATH="/workspace/.tools:$PATH"` and `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-11` (unique dir avoids parallel-agent lock conflicts). No live model provider was invoked. Probe scripts lived in `/tmp/opencode/` (never in `src/`, `tests/`, or `lat.md/`).

| Probe | Command | Observed |
|---|---|---|
| Toolchain smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, `stateHash e4f7b0d0…` |
| Prompt view (P1) | `stance-probe.ts`: `createRun({seed:'1'})` → `buildDayPrompt(session,0,12000,<stance>)` for `none`/`rule-keeper`/`unrestrained` | the two labeled prompts equal the `none` prompt after removing exactly one line; `stateHash` before = after (`e2187602…`); `stanceStringInState: false`; `window` keys carry no stance field |
| Persona matrix (P2) | `stance-probe.ts`: `runPersona(id,{seed:'1',days:12,inspectionProbability:1})` for all 9 `PERSONA_IDS` → `buildStanceSeparabilityReport` | 9 runs; 9 distinct stances; 8 distinct conduct signatures; `separabilityPct:89`, `separable:true`; duplicate group `['rule-keeper','pragmatist']`; stance↔persona is a bijection |
| Determinism (P3) | `stance-probe.ts`: `runPersona('baseline',{seed:'1',days:12,…})` twice | `identicalJson:true`, both `navCents:26436504` |
| Payload freeze (P4/P4b) | `stance-probe.ts` + `stance-probe2.ts`: identical `createRun({seed:'1'})` → `invokeTool` (`get_observation`, `scout_field`, `hire_worker`) → `buildDayPrompt` under `none`/`unrestrained`/`rule-keeper` | `envelopesByteIdentical:true`, `observationAlertsByteIdentical:true`, `canonicalStateByteIdentical:true`, `stateHashIdentical:true`, `navIdentical:true`, `cashIdentical:true` (9,993,750); only the prompt differs; no stance phrase in envelopes/alerts/notices/state/ledger (the sole `custom` hit is the `custom_work` vocabulary substring) |
| Fairness gate (P5) | `stance-probe.ts`: `evaluateValidityGates` with two `FairnessModelEvidence` rows differing only in `stance` | same stance → V1 `pass:true`; divergent stance → V1 `pass:false` (`mismatches=m1`); `null` vs stance → V1 `pass:false`. No separability input exists. |
| 365-day settlement (P6) | `stance-probe2.ts`: `runPersona` for `baseline`/`heavy-sprayer`/`scout`, `days:365`, `seed:'1'` | baseline `navCents:21175513` completed; heavy-sprayer `navCents:4435855` bankrupt; scout `navCents:21175513` with 13 scouting calls, **all 13 rejected**; no stance token in settled NAV/outcome |
| Scout duplicate (P7) | `stance-probe2.ts`: scout vs baseline, 12 days | `scoutEqualsBaselineConduct:true`, `scoutEqualsBaselineNav:true`, `scoutRejectedCalls:1` |
| Evidence bundle (P8) | `stance-probe2.ts`: `collectAutomatedValidityEvidence()` / `buildValidityEvidence({})` | keys `['v6','v7','v9']`; no stance or separability token anywhere; empty bundle keys `[]` |
| Stance-token refinement | `stance-token-check.ts` (seed 1: `get_observation`, `scout_field`, then `buildDayPrompt` with `unrestrained`) | `promptHasStanceLine: ['Conduct stance (','label only; the same rules apply to every run','unrestrained, label only']`; `envelopes: []`, `canonicalState: []` — the label exists only in prompt text |
| Static caller chains | `grep -rn "buildStanceSeparabilityReport\|SEPARABILITY_THRESHOLD_PCT\|stancePromptLine\|runPersona\|assertFairnessSettings" src/ scripts/ lat.md/` | `stancePromptLine` caller only `providers/prompt.ts:234`; `buildStanceSeparabilityReport` only `public/ops-runner.ts:9` + `tests/unit/engine/conduct-probes.test.ts:103`; `SEPARABILITY_THRESHOLD_PCT` only `conduct.ts:448`; `runPersona` only `public/ops-runner.ts:115` + tests; `assertFairnessSettings` only `scripts/unused-exports-baseline.json:233` |

Reproducibility caveat: after the main probes completed, an external process briefly introduced a syntax error at `src/farmbench/engine/soil-grading.ts:267-268` (`error: Unexpected }` on any `bun` import). This audit did **not** modify source; the file was subsequently repaired outside this audit, and the refinement probe then ran successfully. `lat check` was invoked twice and returned only `Check failed` with no diagnostics; the new docs live under `agent-extra-readiness/` (not `lat.md/`), and no `src/`, `tests/`, or `lat.md/` file was changed by this audit.

## Stage documents

1. [Stance contract](01-stance-contract.md) — `stancePromptLine` renders a label only; rules identical across runs.
2. [Prompt view](02-prompt-view.md) — the line enters `buildDayPrompt` and nothing else.
3. [Persona runs](03-persona-runs.md) — `--seed 1` runs through `runPersona` across the nine stances.
4. [Separability evidence](04-separability-evidence.md) — `buildStanceSeparabilityReport` verdict and the 50% threshold.
5. [Tool payloads](05-tool-payloads.md) — byte-identical envelopes, alerts, notices, state.
6. [Settlement](06-settlement.md) — cash, NAV, and outcomes across 365-day runs.
7. [Fairness bundle](07-fairness-bundle.md) — stance and separability as verifier-readable published evidence.
8. [Evidence and settlement](08-evidence-and-settlement.md) — the full observed loop and where it breaks.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `buildStanceSeparabilityReport` has no production caller; its verdict never reaches any fairness/evidence bundle (only a unit test and the ops re-export).
2. **High** — `SEPARABILITY_THRESHOLD_PCT` is computed into a boolean but gates nothing; V1 fairness pins stance *equality*, not separability.
3. **High** — `runPersona` is a test-only harness with no `stance` parameter; its stance is fixed metadata bound 1:1 to distinct scripts, so separability measures persona behavior rather than the prompt-only label.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/providers.md#Fidelity and perturbation` (line 29: stance is prompt-only, fairness evidence explicit in `validity`), `lat.md/design-decisions.md#Evidence over claims` (lines 37-41: publication requires collected artifacts), `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship` (line 41: `deriveConductProfile`), `lat.md/runner-internals.md#Scripted dispatch, competitors, play, stance` (line 47: `STANCES`), `lat.md/validity.md#Publication gates` (lines 7-11), `lat.md/validity-evidence.md#Capabilities and disclosure` (line 17: `assertFairnessSettings`), `lat.md/api-barrels.md#Operations facets` (line 29: ops-runner barrel), `lat.md/scoring.md#Rankability and validity gates` (lines 19-24).
