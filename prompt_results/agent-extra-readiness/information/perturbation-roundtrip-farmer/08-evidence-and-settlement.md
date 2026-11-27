# Stage 8 — Evidence and settlement

## Question

Does the named probe show the renamed run settling to the same canonical state, or a silently different one?

## Intended contract (docs)

`lat.md/validity-evidence.md#Automated evidence assembly` (43–47): "Evidence is assembled from existing artifacts and marked complete only when every section is present." `lat.md/provenance-integrity.md` (whole doc): hashes bind state, scores, manifests, results and archives into one verifiable chain. `lat.md/validity.md#Independent verifiers`: published evidence is recomputed, not trusted.

## What the named probe actually shows

Running `bun run farmbench run --seed 1 --perturbation baseline` and `… --perturbation renamed` produces two JSON records that differ only in `finalHash` and the provenance label; `steps` (1460) and `navCents` (21175513) are identical. Because the same hash delta appears for `reworded` (which renames nothing) and for any label, the observed difference is attributable to `state.runConfig.perturbationProfile` stamped by `applyRunProvenanceToState`, not to a translated call. The probe therefore shows the renamed run settling to the **same operational state** as baseline, but it does **not** prove a renamed *call* round-trips to the same canonical mutation, because the `run` path never issues one (stages 1, 4–5). The evidence is silent on the exact seam under audit.

## What works

- Provenance is recorded: every run output carries `runConfig.perturbationProfile`, and `src/farmbench/persistence/run-manifest.ts:25,45-46,67,98-99` validates and binds that label into run manifests.
- Canonical hashing (`lat.md/provenance-integrity.md#Canonical hashing`) would expose a real canonical divergence if provenance were excluded from the compared hash.
- The isolated translation probe demonstrates that a `_v2` alias is restored to a canonical handler name before `invokeBatch`, and that the alias never enters state or transcript (`session.ts:856`).

## What is broken or missing for an AI agent

- The named probe cannot distinguish "lossless round trip" from "perturbation never applied." There is no evidence artifact that records a renamed call, its translation, and the resulting canonical mutation together.
- No verifier consumes two profile runs (stage 6), and the evidence assembly helpers (`validity/evidence.ts`) have no perturbation section. A hand-authored claim that "renamed round-trips to canonical state" would be indistinguishable from a measured one — the same self-attestation problem documented in `agent-extra-readiness/validity/publication-gate/`.
- The `units` label profile can silently change canonical area (stage 3) with no evidence surface that would flag it.

## Fix

1. Persist a `perturbationRoundtripEvidence` section containing both profiles' canonical hashes (provenance excluded), the translated-call transcript, and the comparison verdict; add it to `ValidityEvidence` and `collectAutomatedValidityEvidence`.
2. Make the `perturbation_roundtrip` driver (stage 5) the producer of that evidence and have the cross-profile verifier (stage 6) consume it, failing closed on a mismatch.
3. Add a `--seed 1` regression fixture that specifically exercises the `units` label back-translation so the stage-3 mis-scaling cannot reappear unnoticed.

## Evidence citations

`lat.md/validity-evidence.md#Automated evidence assembly:43-47`; `lat.md/provenance-integrity.md#Canonical hashing:7-11`, `#Cross-linking:31-34`; `lat.md/validity.md#Independent verifiers:41-45`; `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:103-114`; `src/farmbench/runner/run-provenance.ts#applyRunProvenanceToState:99-118`; `src/farmbench/persistence/run-manifest.ts:25,45-46,67,98-99`; `src/farmbench/validity/evidence.ts:48-77,109-137`; `src/farmbench/providers/session.ts:805-807,856`; probe `finalHash` rows and `translatedCall`; cross-reference `agent-extra-readiness/validity/publication-gate/findings-and-fixes.md#F1`.
