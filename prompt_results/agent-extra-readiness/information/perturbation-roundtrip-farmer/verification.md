# Verification

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. No dispatcher probe, model provider, `bun test`, check chain, or lat CLI was run. Runtime evidence: **not re-probed**.

## What was verified

- `applyPromptPerturbation` is a string-only transform (`src/farmbench/runner/perturbation.ts:225-260`), called from `src/farmbench/providers/prompt.ts:660`.
- `perturbedToolName`/`canonicalToolName` are inverse for the `_v2` suffix (`perturbation.ts:111-135`).
- `translatePerturbedCall` restores the tool name before dispatch (`perturbation.ts:200`; `src/farmbench/providers/session.ts:911-913`).
- The dispatcher has no perturbation dependency in its invoke path.
- `displayAreaFields` converts all `AREA_KEYS` to hectares (`perturbation.ts:274-305`) while `translateMetricAreas` reverses only hectare-named keys with `unitsHint=false` (`:153-177`).
- `createProductionVerifiers` does not supply `verifyProfileParity` or `requireProfileParity` (`src/farmbench/validity/production-verifiers.ts:97-113`).

## What was not verified

- A `--seed 1` baseline-vs-renamed canonical hash diff through the CLI.
- Whether any deployment supplies `disclosure.profile` with a parity verifier.

## rg / grep queries used

- `applyPromptPerturbation|perturbedToolList|translatePerturbedCall|PerturbationProfile|PERTURBATION` over `src/farmbench`.
- `verifyProfileParity|profileParity|profile-parity` over `src/farmbench`.
- `verifyProfileParity|declaredSeal|createProductionVerifiers|verifyExecutedCoverage` over `src/farmbench/validity/production-verifiers.ts`.

## Evidence summary

| Claim | Class |
| --- | --- |
| Tool-name round trip is exact | source-verified |
| Units round trip is asymmetric | source-verified |
| Parity verifier absent in production | source-verified |
| Baseline/renamed state equality at runtime | not re-probed |
