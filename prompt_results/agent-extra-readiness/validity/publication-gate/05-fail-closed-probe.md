# Stage 5 — Fail-closed probe

With a null verifier result the gate must fail closed, not silently pass.

## What works

[runtime-probed] `evaluateValidityGates({v1:pinned}, verifiers)` → V1 pass; with `{}` → V1 fail; `evaluateValidityGates({v3:archives}, verifiers)` → V3 pass; with `{}` or `verifyArchive:()=>null` → V3 fail. Source: `evaluateFairness` (`gates.ts:301-332`) sets `commitmentVerified=false` when the recompute hook is absent; `evaluateArchives` (`:385-418`) marks every archive failed when `verifyArchive` is undefined or returns null.

## What is broken or missing for an AI agent

The fail-closed verdict is computed correctly but, per stage 4, is not wired into the self-check exit code used by `runReleaseWorkflow`.

## How to fix it

Keep the gate logic; wire `release.publishable` into `runSelfCheck.pass` and add a regression test that a null recompute hook flips both the gate and the CLI exit code.

## Evidence

[runtime-probed] harness results above. [source-verified] `gates.ts:301-418`.
