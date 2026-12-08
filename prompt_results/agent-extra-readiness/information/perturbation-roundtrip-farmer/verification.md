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

## Enhancement pass

Re-derived each finding from current source; runtime remains unprobed, so every claim stays source-verified.

- Re-verified: `applyPromptPerturbation` is string-only and renames only the `Available tools:` line (`runner/perturbation.ts:225-260`); `perturbedToolName`/`canonicalToolName` are inverse for `_v2` (`:111-135`); `translatePerturbedCall` restores the name before dispatch (`:200`; `providers/session.ts:911-913`); `displayAreaFields` converts all `AREA_KEYS` (`:274-305`) while `translateMetricAreas` reverses hectare-named keys only when `unitsHint` is true (`:153-177`) and no caller passes true (also `runner/play.ts:220-225`); `ValidityVerifiers.verifyProfileParity`/`requireProfileParity` are optional and absent from `createProductionVerifiers` (`validity/gates.ts:107-124`, `:611-651`; `validity/production-verifiers.ts:97-113`); the duplicated profile union and third invariant copy (`runner/perturbation.ts:12-17`; `engine/state/advanced-systems-state.ts:7-12`; `engine/state/invariants-advanced-systems.ts:49-55`).
- Newly checked: no producer populates `disclosure.profile` anywhere in `src/farmbench` (only `validity/gates.ts:634-635` reads it), and the `unitsHint=true` branch has no caller.
- Could not verify: a `--seed 1` baseline-vs-renamed canonical hash diff and whether any deployment supplies `disclosure.profile` with a parity verifier. Runtime **not re-probed** (no provider or dispatcher probe authorized).

Queries used (grep/read only):

```text
grep: displayAreaFields / displayArea( / translatePerturbedCall
grep: providerVisibleTools (for the declared/exposed check in the sibling report)
grep: profile: { / profile?: / disclosure.profile
read: runner/perturbation.ts (full), providers/session.ts:890-929,
      providers/prompt.ts:590-679, :935-984, :1050-1077,
      validity/gates.ts:90-169, :525-664, :920-953,
      validity/production-verifiers.ts:70-129,
      runner/play.ts:200-239, runner/run-provenance.ts:1-90
```

Evidence classes: 4 confirmed + 1 corrected, all source-verified; 0 committed-artifact, 0 runtime-probed, 0 historical.
