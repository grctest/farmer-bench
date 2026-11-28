# Findings and fixes — publication-gate farmer

Three open findings after re-running against current source. The originally suspected "validityReleaseReport evaluates without verifiers" seam is fixed and removed.

## F-01-01 (HIGH) — Public publish CLI silently discards nested evidence shape

**Claim under audit:** The validity collector emits nested `v1…v10` evidence; the public `publish` tool should consume it.

**Live-caller chain / source:** `cli.ts:212-219` → `evaluatePublicationGate` (`publish-gate.ts:28-45`) → `evidenceFromInput` (`:77-85`) → `buildValidityEvidence` (`evidence.ts:52-87`), which reads only flat keys (`committedSeedSetHash`, `outcomes`, `archives`, …). Collector shape: `scripts/validity-gates.ts:280-326` output `{evidence:{v1,…}}`.

**Evidence:** [runtime-probed] nested evidence file → exit 2 with `gates failed: V1,…V10`, each `required evidence was not supplied`; same sections in flat shape → only V1,V3,V10 fail. [source-verified] chain above.

**Agent impact:** An agent following the documented collect→publish workflow always gets a refusal and cannot tell which gate actually failed; effectively publication is unreachable through the public surface.

**Exact fix:** In `evidenceFromInput`, normalize a nested `ValidityEvidence` object into the built evidence (validate shapes, drop unknown keys), or add `fromValidityEvidence()` to `evidence.ts` and call it from the CLI.

## F-01-02 (MEDIUM) — Release workflow self-check does not gate on `release.publishable`

**Claim under audit:** Prompt stage 6 requires publication denied when any gate/verifier is absent; docs claim self-check includes the release bit.

**Live-caller chain / source:** `RELEASE_COMMANDS` (`scripts/release.ts:94-119`) runs `validity:gates -- --self-check --baseline committed`; `runSelfCheck` (`scripts/validity-gates.ts:242-328`) computes `release` but `pass: harnessPass && verifiersSatisfied && (baselineGate?.pass ?? true)` at `:327` omits `release.publishable`. Stale claim: `lat.md/remediation-state.md#Publication and validity`.

**Evidence:** [source-verified] exact code + doc claim; [committed-artifact] self-check last touched `b22a8a34` (2026-11-28 01:32).

**Agent impact:** The release dry run can pass while V1–V9 report not publishable, so the gate is cosmetic in the release workflow.

**Exact fix:** Add `release.publishable` to `runSelfCheck.pass` (and a regression test), or insert a full-gate `validity:gates <evidence.json>` step before golden; correct the doc sentence.

## F-01-03 (LOW) — V10 is always injected with zero attempts when no board is supplied

**Claim under audit:** Prompt stage 4 asks whether every gate id is exercised.

**Live-caller chain / source:** `evidenceFromInput` (`publish-gate.ts:77-85`) adds `v10:{rankedAttemptCount: rankedAttemptCount ?? 0}`; `readRankedAttemptCount` (`:96-111`) returns 0 for a missing/empty board; `evaluateRankedSample` (`gates.ts:264-275`) fails zero/small counts.

**Evidence:** [source-verified] chain above; [runtime-probed] flat evidence without `--board` → V10 fails.

**Agent impact:** Publish always requires a board; intentional fail-closed but undocumented as a prerequisite in `README.md`/CLI help.

**Exact fix:** Document `--board` as required for publication and add it to the CLI usage string.


## Now-fixed items (removed from the open finding count)

- **F-01-R1 — `validityReleaseReport` evaluated with no verifiers — FIXED:** `validityReleaseReport` (`gates.ts:253-262`) now requires `ValidityVerifiers`; V1/V3 fail closed on missing/null verifiers (`:301-418`). [runtime-probed] empty evidence 9/9 fail; pinned V1 passes only with verifier; V3 fails with null verifier. [committed-artifact] `285efe96`, `d65e9624`.
- **F-01-R2 — V1–V9 enumeration/iteration — FIXED:** `ValidityGateId` (`:18-28`) and `evaluateValidityGates` (`:190-247`) evaluate all nine ids plus conditional V10. [runtime-probed] all ids present.
- **F-01-R3 — Production verifiers live — FIXED:** `createProductionVerifiers` + `productionVerifiersSatisfied` are called by `publish-gate.ts:46-55` and `validity-gates.ts:131-150`; `farmbench publish` refuses with exit 2. [runtime-probed] CLI probes.
