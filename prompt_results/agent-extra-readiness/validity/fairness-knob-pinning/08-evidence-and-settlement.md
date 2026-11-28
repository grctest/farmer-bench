# Stage 8 — Evidence and settlement

A fixed-seed 365-day year must produce observable fairness-pinning evidence.

## What works

`scripts/validity-gates.ts#runCollection` reports `evidence`, `release`, `verifierResults`, `missing` and `publishable`; `disclosure.ts#assertSeedDisclosure` and `assertFairnessSettings` verify the commitment and knobs against the first model. `lat.md/validity-evidence.md:51-55` documents that sections are assembled, never invented.

## What is broken or missing for an AI agent

The fairness section remains opt-in and has no in-repo producer; a season run alone does not generate it. No agent-visible tool reports which knobs were pinned.

## How to fix it

Wire a fairness collector into the automated evidence path and project the pinned knob set into the collection report so the evidence is both produced and observable.

## Evidence

[source-verified] `evidence.ts:123-151`; `disclosure.ts:125-152`; `lat.md/validity-evidence.md:51-55`.
