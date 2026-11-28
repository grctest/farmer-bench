# Stage 3 — Evidence assembly

Each fairness-relevant knob must be backed by a pinned evidence section.

## What works

`buildValidityEvidence` (`evidence.ts:52-87`) maps `committedSeedSetHash` + `models` to `v1`; `collectAutomatedValidityEvidence` (`:123-151`) auto-fills only V6/V7/V9 and leaves V1–V5/V8 opt-in by design, so a missing fairness section fails closed rather than being invented. `scripts/validity-gates.ts:280-326` emits nested `evidence.v1`.

## What is broken or missing for an AI agent

No module in `src/` or `scripts/` constructs a `FairnessModelEvidence` record from a `--seed 1` run — grep finds only type declarations and gate comparisons. The agent must hand-author the fairness evidence to publish, which the persona explicitly forbids.

## How to fix it

Add a `collectFairnessEvidence(seed, models)` producer that derives the twelve fields from `buildSeedDisclosure`, `assertFairnessSettings` and the run manifest, and wire it into `collectAutomatedValidityEvidence`.

## Evidence

[source-verified] repo-wide grep for `FairnessModelEvidence` construction; `evidence.ts:123-151`.
