# Verification - one-run leaderboard farmer

## Verified

- Read the prompt, `lat.md/validity.md`, `lat.md/validity-evidence.md`,
  `lat.md/scoring.md#Rankability and validity gates`,
  `lat.md/design-decisions.md#Gameability resistance` and the root
  `README.md`.
- Read `validity/gates.ts` (gate set, V1, V10, verifier requirements),
  `validity/publish-gate.ts` (board parsing, evidence normalisation, profile),
  `validity/evidence.ts#validityEvidenceComplete`,
  `validity/capabilities.ts#capabilityEnforcementReport`,
  `runner/rankability.ts` and the publication guard in `runner/results.ts`.
- Runtime probe of `evaluatePublicationGate` on a crafted evidence file with a
  one-model all-null fairness section and four board variants
  (`10+1`, no board, empty board, `10+malformed`).

## Not verified

- No `bun test`, no golden tests, no check chain, no benchmark script, no live
  provider (forbidden by the brief).
- V11 nightly and V12 disclosure were not runtime-exercised; their
  conditionality is `source-verified`.
- No full season or scored run; V10 and V1 were exercised through the
  publication gate directly.

## Commands used

```sh
cd /workspace/farmer-bench
bun /tmp/opencode/probe48.ts
```

No source, test, catalog, configuration or `lat.md` file was modified.
