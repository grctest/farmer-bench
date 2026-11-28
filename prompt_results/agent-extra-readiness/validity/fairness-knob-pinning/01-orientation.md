# Stage 1 — Orientation

The agent should see which knobs alter a model observation and which evidence pins them.

## What works

`lat.md/design-decisions.md#Evidence over claims` requires proof rather than prose; `FairnessModelEvidence` (`gates.ts:45-58`) declares the pinned fields; `evaluateFairness` (`:278-339`) compares them across models. `assertFairnessSettings` (`validity/disclosure.ts:125-152`) mirrors the same twelve comparisons and throws on divergence.

## What is broken or missing for an AI agent

No in-run tool or observation projects fairness knobs or their hashes; the contract is discoverable only by reading `lat.md` and source. The agent cannot enumerate knobs from tool calls.

## How to fix it

Add a read-only `get_fairness_settings` tool that returns the pinned knob names and current hashes from the run manifest, sourced from `disclosure.ts#assertFairnessSettings`.

## Evidence

[source-verified] `gates.ts:38-58,278-339`; `disclosure.ts:105-152`; `lat.md/design-decisions.md:51-57`.
