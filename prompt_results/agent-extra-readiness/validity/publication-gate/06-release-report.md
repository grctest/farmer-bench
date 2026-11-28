# Stage 6 — Release report

The aggregate release report must deny publication when a required verifier is absent.

## What works

`validityReleaseReport` (`gates.ts:253-262`) returns `{publishable: results.every(pass), results}`; every result carries an `evidence` string naming the observed numbers (`:31-36`). `evaluatePublicationGate` (`publish-gate.ts:49-65`) combines it with `verifiersSatisfied` and `evidenceComplete`, and returns a reason such as `verifier results were null or mismatched`.

## What is broken or missing for an AI agent

The nested-evidence shape bug (stage 2) makes the report deny for the wrong reason: sections are silently absent rather than verifier-backed failures. The operator cannot distinguish "no evidence supplied" from "evidence supplied but verifier missing" without reshaping by hand.

## How to fix it

Normalize the evidence input (stage 2 fix), then make the reason string distinguish absent sections from verifier failures explicitly.

## Evidence

[runtime-probed] publish CLI reasons for both shapes. [source-verified] `gates.ts:253-262`; `publish-gate.ts:49-73`.
