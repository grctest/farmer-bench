# Findings and fixes - baseline recompute

All findings are **source-verified** static traces (including arithmetic on committed constants). No runtime probe was run.

Summary: 0 Critical, 2 High, 2 Medium, 2 Low.

## High

### BL-01 - The committed baseline evidence cannot pass its own beatability rule

- **Where:** `src/farmbench/validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT` (`:110-133`: `cash_out` NAV 17,243,161c, `survivalistNavBySeed['1']` 15,075,711c) -> `#evaluateBaselineReleaseGate` (`:226-230`, requires `heuristicNav > baseline.navCents`) <- `#evaluateRecomputedBaselineReleaseGate` (`:279-290`) <- `scripts/validity-gates.ts:620-628` (`--baseline committed`) <- `scripts/release.ts:144-149`.
- **Why:** 15,075,711 <= 17,243,161, so the gate records `cash_out:1 heuristic ... <= baseline ...` and returns `pass: false`. If the re-run reproduces the committed survivalist NAV, beatability fails; if it differs by more than the 1-cent tolerance, `recomputeHeuristicNavs` (`:324-329`) reports a heuristic mismatch and also fails. The release baseline check is deterministically red.
- **Fix:** regenerate the committed values from the current engine (`scripts/baseline-emit.ts`) and confirm the survivalist NAV beats both operator baselines; or change the beatability rule if beating cash-out is not intended.
- **Positive regression scenario:** after regeneration, `evaluateRecomputedBaselineReleaseGate(COMMITTED_BASELINE_GATE_INPUT)` returns `pass: true`.
- **Negative regression scenario:** tampering a committed NAV still fails with an evidence mismatch.

### BL-02 - Baseline recomputation is optional and outside the publication decision

- **Where:** `scripts/validity-gates.ts#runCollection` (`:616-628`, only when `--baseline` is passed) vs `src/farmbench/validity/gates.ts#ValidityGateId` (`:21-34`, no baseline gate) and `src/farmbench/cli.ts:45-46` (`validity`/`publish` have no baseline option).
- **Why:** without `--baseline`, no baseline evidence is produced or checked; `validityReleaseReport` never sees it. `farmbench publish` can therefore approve with no baseline recomputation, and the only enforcement lives in an optional flag of a script.
- **Fix:** add baseline evidence to `ValidityEvidence` and a mandatory gate (or extend V11), and expose it through the CLI.
- **Positive regression scenario:** publication refuses when the baseline gate fails.
- **Negative regression scenario:** a passing baseline gate does not change other gates.

## Medium

### BL-03 - The plain baseline gate trusts supplied NAVs

- **Where:** `src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate` (`:210-237`, reads `survivalistNavBySeed` directly).
- **Why:** called with fabricated values it returns `pass: true`. Today its only production caller is the strict gate with `verifiedNav` (`:281`), but it is exported and its name does not warn future callers.
- **Fix:** make it module-private or rename it to `evaluateSuppliedBaselineClaims` and require a branded verified-NAV type.
- **Positive regression scenario:** a type error prevents passing raw parsed input.
- **Negative regression scenario:** the strict gate still works.

### BL-04 - The baseline emitter is unwired and two helpers have no live caller

- **Where:** `scripts/baseline-emit.ts` has no `package.json` entry (`package.json:33-35` lists only reference scripts); `docs/reference/committed-baselines.json` does not exist. `runOperatorBaselines` (`baselines.ts:31-50`) is called only there (`scripts/baseline-emit.ts:43`); `compareBaselines` (`:74-92`) has no caller outside its own module; `heuristicBeatsBaseline` is called only by `compareBaselines`.
- **Why:** the committed constant has no regeneration/verification artifact, and `compareBaselines` is a published helper with no caller.
- **Fix:** add `baseline:emit` to `package.json`, commit the artifact, and either use `compareBaselines` or delete it.
- **Positive regression scenario:** `bun run baseline:emit --check docs/reference/committed-baselines.json` passes.
- **Negative regression scenario:** a stale artifact fails.

## Low

### BL-05 - Parse accepts malformed hashes and duplicate baseline rows

- **Where:** `src/farmbench/validity/baselines.ts#parseBaselineGateInput` (`:167-192`).
- **Why:** `finalHash` only needs to be a string, `outcome` any string, and duplicate `(driverId, seed)` rows are accepted and re-run twice.
- **Fix:** validate the hash/outcome domains and reject duplicates.
- **Positive regression scenario:** `finalHash: 'x'` throws a named TypeError.
- **Negative regression scenario:** the committed input parses.

### BL-06 - Driver exceptions escape the release gate

- **Where:** `src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate` (`:260-264,312-315`).
- **Why:** a `runLifecycleDriver` throw rejects the promise instead of returning `pass: false` with a structured failure; the release step still exits nonzero, but the failure is not represented in the gate result.
- **Fix:** catch per-driver errors and push them into `failures`.
- **Positive regression scenario:** a forced driver error returns `pass: false`.
- **Negative regression scenario:** a clean run is unchanged.
