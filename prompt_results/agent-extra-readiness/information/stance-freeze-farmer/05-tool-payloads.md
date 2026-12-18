# Stage 5 — Tool payloads

**Question:** are tool results byte-identical across stances for the same seed and actions?

## What works (source-verified)

- A word-boundary search for `stance|Stance` over `src/farmbench/**/*.ts` returns hits only in: `runner/stance.ts`, `providers/prompt.ts`, `providers/session.ts` (`ProviderDayOptions.stance`, passed to the prompt), `settings.ts`, `season/{cli,orchestration,attempt,reports,manifests}.ts`, `runner/{personas,conduct,lifecycle-drivers,play,results,labels}.ts`, `validity/{gates,evidence,disclosure,publish-gate,production-verifiers}.ts`, `public/ops-runner.ts`, `cli/commands/play.ts`, and `api-manifest.json`.
- **No hit** in `src/farmbench/runner/dispatcher.ts`, `dispatcher-transcript.ts`, `invoke-guards.ts`, `tool-validation.ts`, any `src/farmbench/tools/**` handler, any `src/farmbench/engine/**` system, or `core/rng.ts`. Therefore stance cannot be read by a dispatcher route, tool handler, alert builder or RNG draw.
- `src/farmbench/public/ops-runner.ts#ToolEnvelope` and `dispatcher.ts#ToolEnvelope` carry `status`, `stateHash`, `navCents`, `roundsUsed`/`roundsLeft`, optional `phaseClosed`/`advisory`, and failure data — none has a stance field (`lat.md/public-api.md#Tool envelopes`). `boundToolResultData` (`dispatcher-transcript.ts`) caps payloads and attaches a canonical digest; it has no stance input.
- Observation alerts come from `engine/observe*` and `engine/realism/zone-observation.ts`; none reads stance, so the stance string cannot appear in an alert.

## What is broken / missing for an AI agent

- **F8 (Low): the freeze is structural, not evidenced.** No committed test asserts that two stances with the same seed and the same action script yield byte-identical tool envelopes, `stateHash`, NAV and cash. The only stance-adjacent test uses different seeds per persona (`tests/unit/engine/conduct-probes.test.ts:23`) and never varies stance. Under `lat.md/design-decisions.md#Evidence over claims`, an untested invariant is a claim, not evidence.
- Note the one place stance *does* touch a hash: `prompt.ts:604–610` includes `stance: stanceLine` in the **prompt content hash** when `promptContentHash` is enabled. That is the model-view identity, not a tool payload or settled value; it is the intended seam and is not a defect.

## Fix

Add a deterministic invariance test: for seed `'1'`, replay one fixed action list through `createSession`/`invokeTool` twice, differing only in `stance`, and assert `canonicalHash(envelopes)`, per-call results, `stateHash`, `navCents` and ledger cash are equal, while the rendered prompt strings differ by exactly the stance line. Publish that report beside the separability evidence so a verifier can read both halves of the freeze.

*Evidence: source-verified (word-boundary caller search). No runtime probe was run.*
