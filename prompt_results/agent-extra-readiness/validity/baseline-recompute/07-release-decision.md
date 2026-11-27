# Stage 7 — Release decision

## Question

Does the recomputed-baseline release gate fail closed on an unverified claim, and does that decision reach a publication action?

## Intended contract (docs)

`lat.md/validity.md#Publication gates:7-11` names `ValidityGateId`, `evaluateValidityGates`, and `validityReleaseReport` as the publish/no-publish decision. `lat.md/validity-evidence.md#Baselines:7-11` says `evaluateBaselineReleaseGate` blocks release on regression and the recomputed gate verifies evidence first. `lat.md/scripts-and-tooling.md#Verification scripts:7-17` lists aggregate `check` as the enforcement surface; `lat.md/navigation#Scoring, seasons, and validity:19-23` points operators to those gates.

## What works

- The strict gate itself fails closed on operator NAV/hash mismatch, missing heuristics, and empty baseline sets: `pass: gate.pass && mismatches.length === 0` (`baselines.ts:234`), `baselineIds.length > 0` requirement (192), and the missing-heuristic failure (181–184). Honest seed 1 input returned `pass: true, failures: [], baselineIds: ['null','cash_out']`.
- The CLI propagates the decision to its exit code: `scripts/validity-gates.ts:308` returns 1 when `!baselineGate.pass`. Fabricated NAV/hash → exit 1; honest → exit 1 too, but only because V1–V5/V8 are missing, not because of the baseline.
- A malformed baseline file also fails closed: parse errors at `scripts/validity-gates.ts:270-275` print `Unable to read baseline evidence` and return 1.
- The V1–V9 report is independent of the baseline gate; in all probes `report.publishable: false` with `missing: ['V1','V2','V3','V4','V5','V8']`, so the collection path never claims full publication from baseline evidence alone.

## What is broken or missing for an AI agent

- **The decision is not wired into release.** `package.json:15` aggregate `check` does not call `validity:gates`; `scripts/release.ts#RELEASE_COMMANDS:28-41` has no validity/baseline step and `writeReleaseJson` (100-131) never consults a gate result. No `farmbench publish` command exists. A fabricated baseline can therefore reach a release untouched (the same seam recorded in `agent-extra-readiness/validity/publication-gate/findings-and-fixes.md` F2).
- **The gate can be omitted silently.** `bun run validity:gates -- --collect` with no `--baseline` produced output with **no `baselineGate` field** and still exited 1 only for the V1–V9 gaps. There is no "baseline not verified" failure when the flag is absent, so a caller cannot distinguish "not checked" from "not applicable" without reading the CLI help.
- **Public API gap.** `src/farmbench/public/ops-validity.ts:1-46` and `src/farmbench/public/validity.ts:1-2` export no baseline helper; the generated `api-manifest.json` has zero occurrences of any of the six baseline symbols. The recompute path is a private script-only capability, not a public tool the agent can call.
- **Dead published helpers.** `runOperatorBaselines` and `compareBaselines` have zero callers; the only strict-gate caller is `scripts/validity-gates.ts:269`. `heuristicBeatsBaseline` and `evaluateBaselineReleaseGate` are reached by the strict gate and unit tests only. The "baseline release gate" is therefore a single narrow CLI branch, not a system-wide decision.

## Fix

1. Insert `validity:gates --collect --baseline <committed>` into `package.json:15 check` and `scripts/release.ts#RELEASE_COMMANDS` before `golden`; gate `writeReleaseJson` on a fresh, publishable report plus `baselineGate.pass === true`.
2. Make a missing baseline evidence flag a gate-level failure (`baselineGate: {pass:false, failures:['no baseline evidence supplied']}`) so omission cannot look like success.
3. Re-export the strict gate, parser, and emit helper from `src/farmbench/public/ops-validity.ts` and regenerate `api-manifest.json`.
4. Wire `runOperatorBaselines`/`compareBaselines` into the emit script (F3) or remove them from the published surface.

## Evidence citations

`src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate:169-196`, `#evaluateRecomputedBaselineReleaseGate:204-237`; `scripts/validity-gates.ts:262-276,294-309`; `package.json:15,40-43`; `scripts/release.ts#RELEASE_COMMANDS:28-41`, `#writeReleaseJson:100-131`; `src/farmbench/public/ops-validity.ts:1-46`; `lat.md/validity.md#Publication gates:7-11`; `lat.md/scripts-and-tooling.md#Verification scripts:7-17`; CLI probe artifacts `cli-honest.json`, `cli-fab-heur.json`, `cli-fab-all.json`, `cli-no-baseline.json`.
