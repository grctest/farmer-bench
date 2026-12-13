# Stage 1 - Orientation

Does the agent see which knobs alter what a model observes and which evidence pins them?

## Intended contract

`lat.md/design-decisions.md#Evidence over claims` says publication requires collected artifacts, not prose assertions; every V1-V9 evidence section is optional and a missing one fails closed; V1 fairness pins the seed-set commitment and every knob the model can see (start state, prompt, rules, tools, settings, inspection, stance, difficulty, observability, perturbation) and requires an independent verifier to recompute the commitment.

## What works

- The rationale is documented and linked to code: `lat.md/design-decisions.md:61-65` names `evaluateValidityGates`, `ValidityEvidence` and `METHODOLOGY_CHECKS`.
- `FairnessModelEvidence` (`src/farmbench/validity/gates.ts:51-64`) enumerates eleven pinned items: seed set, start state, prompt, rules, tools, settings plus inspection probability, stance, difficulty, observability and perturbation.
- The docs state that all-null knobs do not satisfy V1 (`lat.md/validity.md:73`), and the gate implements that (`knobsSet`, `gates.ts:688-699`).

## What is broken or missing for an agent

1. The fairness contract is not discoverable from the CLI or the public API. `FairnessModelEvidence` is a type-only export (`src/farmbench/public/ops-validity.ts`), and `farmbench --help` (`src/farmbench/cli.ts:20-67`) says nothing about V1 knobs or how to produce fairness evidence.
2. There is no in-game surface that tells the agent which observability/perturbation/stance/difficulty knobs are active. The observation exposes `observability` only when a partial level transformed the view (`src/farmbench/engine/observe.ts:2878-2883`), and nothing reports the active stance or inspection probability.
3. The design rationale itself is the only place that explains why these eleven items are the complete set; the code does not derive the list from a registry of observation-affecting options.

## How to fix

- Publish a fairness evidence schema/help text (gate id, required fields, verifier requirement) on `farmbench validity --help`.
- Add the active observability/perturbation/stance/inspection labels to the run observation metadata so an agent can see the knobs it is running under.
- Derive the pinned knob list from one registry of observation-affecting run options instead of a hand-maintained interface.

## Evidence class

Source-verified. Runtime not re-probed.
