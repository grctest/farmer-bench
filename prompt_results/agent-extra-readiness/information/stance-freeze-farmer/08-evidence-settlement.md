# Stage 8 — Evidence and settlement (named probe)

**Question:** does the named probe show the stance changing fairness evidence only, never tool payloads or settlement?

## Probe status — not re-probed

Per operator constraint, no test harness, dispatcher/script probe or live model provider was run in this audit. The prescribed fixed-seed dispatcher probe (drive `--seed 1` through `runPersona` across stances, compute separability, diff payloads and settlement) is therefore **skipped**; runtime behavior was not re-probed. Everything below is static file/symbol evidence with named live caller chains. A committed test assertion is labeled `committed-artifact`, not an observed run.

## Static outcome

| Half of the contract | Static verdict | Evidence |
|---|---|---|
| Stance is prompt-only, rules identical | **Holds** | `stance.ts#stancePromptLine` (64–68); `prompt.ts#buildDayPrompt` (567, 664, 607); no stance read in dispatcher/tools/engine/scoring/RNG (word-boundary grep). |
| Tool payloads byte-identical across stances | **Holds by construction, untested** | No stance field in `ToolEnvelope`; F8 invariance test missing. |
| Cash/NAV/outcomes frozen | **Holds by construction, untested** | `season/attempt.ts` score from state; stance only manifest metadata (278, 284); F8. |
| Stance label in fairness/evidence bundle | **Holds** | `AttemptManifest.stance`, V1 pin (gates.ts:736, 751–752), `assertFairnessSettings` (disclosure.ts:243), result provenance (results.ts:209–210). |
| Separability verdict in bundle and gating | **Fails** | No production caller (ops-runner re-export + test only); `collectAutomatedValidityEvidence` does not fill it; absent passes V1 (gates.ts:782–787). |
| Can the named probe even be run today? | **No** | `runPersona` has no stance parameter (`PersonaRunOptions`, personas.ts:293–298); persona scripts differ by id; no harness holds actions constant while varying stance. |

## End-to-end loop assessment

The model-view half of the loop is live: settings → season options → `ProviderDayOptions.stance` → `buildDayPrompt` → stance line, with prompt fingerprint changed and canonical state untouched. The settlement half is frozen by lack of any stance read in settlement code. The **evidence half is dead**: `buildStanceSeparabilityReport` measures a real verdict but no season ever calls it, the fairness gate treats absence as a pass, and the shipped matrix's only committed measurement is `separable === false` (conduct-probes.test.ts:106, `committed-artifact`). So a verifier reading the published bundle sees the stance label but no separability evidence; the "stance changes fairness evidence only" contract is unfulfilled in practice.

## What an agent actually needs

1. A stance-varying harness with a fixed action script at `--seed 1` (add `stance` to `PersonaRunOptions` or a dedicated sweep) — fixes F1.
2. A production collector that calls `buildStanceSeparabilityReport` and attaches the report to validity evidence — fixes F2.
3. A gate that fails when the report is absent or `separable === false`, publishing `separabilityPct` — fixes F3/F4.
4. A seeded invariance test proving payload/NAV/stateHash equality across stances — fixes F8.

## Fix summary

See [findings-and-fixes.md](findings-and-fixes.md). No source change was made by this audit.

*Evidence: source-verified; committed test assertion used only as a historical lead. No runtime probe was run.*
