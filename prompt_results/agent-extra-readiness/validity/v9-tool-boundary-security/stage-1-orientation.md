# Stage 1 - Orientation

Question: does the agent see what V9 must prove?

## What works

The docs state the contract clearly. Independent verifiers: V1, V3, V9 and V13 fail closed without verifiers; V9 recomputes the tool boundary and secret scan (`lat.md/validity.md:63-67`). Publication: evidence is recomputed, never trusted, and `createProductionVerifiers` builds the real hooks (`lat.md/validity.md:71-75`). Gameability resistance: probes must remove free wins (`lat.md/design-decisions.md:67-73`). Tool envelopes: the declared public surface and discriminated envelopes are described in `lat.md/public-api.md:19-25`. `GATE_NAMES` names V9 "Tool-boundary security" (`src/farmbench/validity/gates.ts:279`) and `ValidityGateId` includes it (`gates.ts:30`).

## What is broken

Nothing at orientation. The docs are explicit that a missing verifier fails V9, and the code matches.

## Fix

None.

Runtime: not re-probed.
