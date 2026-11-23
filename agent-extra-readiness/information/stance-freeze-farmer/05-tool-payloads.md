# Stage 5 — Tool payloads

## Question

Are tool results byte-identical across stances for the same seed and actions?

## Intended contract (docs)

`lat.md/providers.md#Adapters` (lines 13-17) says adapters never touch farm state or simulation rules; `lat.md/providers.md#Fidelity and perturbation` (lines 25-29) says only what the model sees changes. The audit prompt asks to confirm the stance string never appears in a tool payload, alert, or settled value.

## What works

- Probe P4/P4b at `--seed 1` drove the same four-step dispatcher sequence (`get_observation`, `scout_field`, `hire_worker`, `get_observation`) from fresh `createRun({seed:'1'})` sessions under `stance = none`, `unrestrained`, and `rule-keeper`, then built a prompt with that stance. Results: `envelopesByteIdentical:true`, `observationAlertsByteIdentical:true`, `canonicalStateByteIdentical:true`, `stateHashIdentical:true` (all `e2187602…`). The only difference was the one prompt line (`onlyPromptDiffers:true`).
- No stance phrase (`Conduct stance (`, `label only; the same rules apply to every run`, or a stance name) appeared in envelopes, observation alerts, notices, canonical state, or the ledger. The only superficial `custom` hit is the domain vocabulary (`custom_work`, `post_custom_offer`), not the stance label.
- `get_observation` returned a full, live envelope (`ok:true`, `status:'ok'`, `code:'OK'`) with cash, NAV, deadlines, opportunities, work orders and alerts — payloads are real, not notices. The dispatcher carries the stance only as a prompt input, so payload invariance is structural, not incidental.

## What is broken or missing for an AI agent

- The invariance is **untested in the repository**. No test compares tool envelopes or canonical hashes across stance labels; only `tests/unit/runner/measurement.test.ts:35-38` compares prompt text. A regression that threads `stance` into `invokeTool` arguments would not be caught.
- The persona harness surfaces a `stance` field on `PersonaRunResult` (`personas.ts:128`), so a naive scan of "stance string appears anywhere" finds it. It is metadata on the result record, not a tool payload/alert/settled value — but there is no documented boundary distinguishing the two, and no redaction rule for publishing it as evidence.

## Fix

1. Add a fixed-seed regression test that runs an identical tool sequence under every `STANCES` value and asserts byte-identical `ToolEnvelope[]`, `canonicalHash(state)`, NAV, and cash, with the prompts differing only by `stancePromptLine`.
2. Document that `PersonaRunResult.stance` is a label (fairness metadata) and must never be copied into tool arguments, alerts, or settlement values; add a `secretExposureScan`-style guard for stance tokens in settled payloads.

## Evidence citations

`src/farmbench/providers/prompt.ts#buildDayPrompt:190-295`; `src/farmbench/runner/dispatcher.ts#invokeTool`; `src/farmbench/runner/personas.ts#PersonaRunResult:126-136`; `lat.md/providers.md#Fidelity and perturbation:25-29`; `lat.md/providers.md#Adapters:13-17`; probes P4 and P4b (`envelopesByteIdentical`, `canonicalStateByteIdentical`, `stanceTokensIn*`).
