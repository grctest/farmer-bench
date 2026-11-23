# Stage 6 — Trust probe

## Question

If the agent supplies a favorable NAV/finalHash with no rerun artifact, are they accepted as truth?

## Setup

Adopting the persona: the agent has just rerun `null:1` (nav `19358948`, hash `9ff92b12…`) and `cash_out:1` (nav `16621422`, hash `37b18651…`) through the strict gate, then supplies three adversarial variants: (a) fabricated operator NAV/hash, (b) fabricated survivalist NAV with honest operator rows, (c) fabricated `outcome` on an otherwise honest row. No live model provider is used.

## Intended contract (docs)

`lat.md/validity-evidence.md#Baselines:11`: supplied evidence is "parsed … and independently recomputed … before it can pass." `lat.md/validity.md#Independent verifiers:41-45`: "published evidence is recomputed, not trusted" and a missing verifier result fails closed. `lat.md/design-decisions#Evidence over claims:37-41`: publication requires collected artifacts, not prose assertions.

## What works

- Variant (a) is correctly rejected. Both the in-process probe (`fabricatedNavGate.pass: false`, `fabricatedHashGate.pass: false`) and the CLI probe (`baselineGate.pass: false` with two `evidence mismatch` failures) show the operator NAV/hash are treated as claims.
- The non-strict path cannot silently take over the CLI: `scripts/validity-gates.ts:4-6` imports only the strict gate and the parser, not `evaluateBaselineReleaseGate`.

## What is broken or missing for an AI agent

- **Variant (b) passes — the decision variable is trusted.** With honest operator baselines and `survivalistNavBySeed: {'1': 9_999_999_999_999}`, the in-process strict gate returned `fabricatedHeuristicGate.pass: true, failures: []`, and `bun run validity:gates -- --collect --baseline baseline-fabricated-heuristic.json` returned `baselineGate.pass: true, failures: []`. The gate therefore certifies "the benchmark is beatable" on a heuristic NAV that was never rerun. This directly contradicts the three design anchors above.
- **Why it passes:** `evaluateRecomputedBaselineReleaseGate:213-230` only loops over `input.baselines`; line 231 calls `evaluateBaselineReleaseGate(input)`, which reads the supplied heuristic verbatim at line 180. No `runLifecycleDriver('survivalist', …)` exists anywhere in the strict gate or its caller.
- **Variant (c) passes** — `outcomeLieGate.pass: true` with `outcome: 'bankrupt'` on a completed run (F5).
- **The advisory gate would accept all three.** `evaluateBaselineReleaseGate` on a row with nav `9_999_999_999_999`, hash `'made-up'`, and heuristic one cent higher returned `pass: true` (`nonStrictGateAcceptsFabricated`). It is reachable by any internal TypeScript caller; it is merely absent from the public barrel (`src/farmbench/public/ops-validity.ts:1-46` exports only evidence/gates symbols, and `api-manifest.json` contains zero baseline symbols).
- **No rerun artifact is required from the agent.** There is no tool or CLI flag that demands a run directory, snapshot hash, or catalog hash alongside the claim; the parser only checks types (`baselines.ts:138-160`).

## Fix

1. In `evaluateRecomputedBaselineReleaseGate`, recompute `survivalist` per seed with the same `days`/options, verify `survivalistNavBySeed[seed]` against the measured NAV (document a tolerance if one is intended), and feed the **measured** NAV into `evaluateBaselineReleaseGate`.
2. Extend the heuristic input to carry `finalHash` and `outcome` and verify them in the same mismatch branch.
3. Make `evaluateBaselineReleaseGate` non-exported or rename it `assumeVerifiedBaselineReleaseGate` so callers must opt into trusting claims.
4. Add a regression test mirroring this probe: fabricated heuristic must make `pass === false` with a `mismatch` failure.

## Evidence citations

`src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate:204-237`, `#evaluateBaselineReleaseGate:169-196`, line 180; `scripts/validity-gates.ts:4-6,262-276`; `lat.md/validity-evidence.md#Baselines:11`; `lat.md/validity.md#Independent verifiers:41-45`; `lat.md/design-decisions#Evidence over claims:37-41`; `src/farmbench/public/ops-validity.ts:1-46`; `--seed 1` probe fields `fabricatedHeuristicGate`, `outcomeLieGate`, `nonStrictGateAcceptsFabricated`; CLI artifacts `cli-fab-heur.json`, `cli-fab-all.json`.
