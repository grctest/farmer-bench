# Stage 3 - Automated collection

**Question:** run `collectAutomatedValidityEvidence`; which sections are generated and
which stay opt-in?

## What the docs promise

`lat.md/validity-evidence.md` § *Automated evidence assembly*: the collector "auto-fills
the deterministic V6/V7/V9 sections from the live harnesses (`collectExploitSuiteEvidence`,
`collectDominanceEvidence` and a measured tool boundary ...), while externally derived
V1-V5 and V8 remain opt-in so missing evidence still fails closed." The V13 coverage path
is described separately in § *Coverage and methodology* via `collectCoverageEvidence`.

## What the code actually does

`src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` (evidence.ts:458-506):

- Generated when `collectDeterministicChecks` is true (the default):
  - V6 `exploits: base.exploits ?? collectExploitSuiteEvidence()` (evidence.ts:494);
  - V7 `dominance: base.dominance ?? collectDominanceEvidence()` (evidence.ts:495);
  - V13 `coverage: base.coverage ?? collectCoverageEvidence()` (evidence.ts:496);
  - V9 `security: base.security ?? capabilityEnforcementReport({declaredTools,
    exposedTools, secrets, publicPayloads})` (evidence.ts:497-504).
- Opt-in (must be supplied by the caller): V1-V5, V8, V10-V12, plus the advisory
  authority/portable-seal/operator-integrity fields.
- `collectDeterministicChecks: false` returns `buildValidityEvidence({...base,
  ...architectureSection})` with no live sections at all (evidence.ts:483-484).

## Live-caller chain

- `scripts/validity-gates.ts#runCollection` calls it at validity-gates.ts:666-676 with
  `exploits` explicitly overridden by `staticExploits + engineExploits`
  (validity-gates.ts:654-663).
- `scripts/validity-gates.ts#runSelfCheck` calls it at validity-gates.ts:375-380.
- No other production caller exists (`tests` excluded).

## What works

- With `collectDeterministicChecks: false`, the returned bundle is exactly the supplied
  base; every subsequent gate for an omitted section is either `missing()` or fails its
  verifier. The skip fails closed.
- The live V9 measurement uses the same declared/exposed pair for evidence and verifier in
  the collection path, so the boundary verdict is consistent (`measureToolBoundary`,
  capabilities.ts:289-320).
- The V7 dominance sweep is recomputed by the production verifier
  (production-verifiers.ts:124, 154), so a base V7 cannot masquerade as the live sweep on
  release paths (Info I3).

## What is broken or missing for an AI agent

- **C1 (Critical):** in `runCollection` the V6 evidence is `static + engine` while the V6
  verifier recomputes `static` only, so V6 always fails with `recomputed=mismatch`
  (validity-gates.ts:654-663; production-verifiers.ts:122; gates.ts:948-972;
  engine-exploits.ts:174-180). The collector faithfully carries the combined section; the
  verifier is the mismatched half.
- **C2 (Critical):** V13 static coverage is collected (evidence.ts:496), but
  `runCollection` creates production verifiers without harness collection, so
  `verifyExecutedCoverage` returns null and `evaluateCoverage` fails V13 unconditionally
  (validity-gates.ts:681-683; production-verifiers.ts:125-136, 152; gates.ts:1108-1122).
- **H5 (High):** when `--base` supplies V9, the live secret/payload scan is skipped and the
  collection-path verifier is built without `secrets`/`publicPayloads`
  (validity-gates.ts:505, 512-533; evidence.ts:497-504; production-verifiers.ts:112-119),
  so a supplied public payload containing a real secret is never scanned.
- **M2 (Medium):** `--base` can carry only v1-v10 (validity-gates.ts:460-471), so the
  collector's v13 output cannot be fed back into a later collection; a prior collection
  artifact is rejected with `unsupported key in --base evidence: v13`.
- **L2 (Low):** the doc names only V6/V7/V9 as auto-filled; V13 (and runtime reprobe) are
  also filled.

## Fixes

- Align the V6 composition (C1).
- Collect harness evidence or inject executed coverage in `runCollection` (C2).
- Always run the live V9 scan in collection and pass the operator's secrets/payloads to the
  verifier (H5).

## Verdict

The collector itself is correct and fail-closed; the collection *script* composes its
sections in ways that make V6 and V13 impossible to pass.
