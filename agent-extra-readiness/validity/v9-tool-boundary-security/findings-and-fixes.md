# Findings and fixes — V9 tool-boundary security

Severity is ranked by whether the defect can let a release ship with false security evidence. Every finding cites either a live-caller chain (including the caller) or a fixed-seed probe result (IDs P0–P4 are defined in [README.md](README.md)). Fix locations are file/symbol level; fixes are proposals only and were not implemented by this audit.

## F1 CRITICAL: Self-check headline is stub-sourced

**Finding.** `scripts/validity-gates.ts#runSelfCheck` builds its `capabilities` field with `capabilityEnforcementReport({ declaredToolsOnly: true })` (line 170) — no declared/exposed lists, no secrets, no payloads — and folds that stub's `pass` into the command's top-level `pass` (line 191). The exact suspected seam is live: the headline V9 evidence is a bare boolean, not a measurement. The same self-check also computes a measured `evidence.v9` via `collectAutomatedValidityEvidence()` (line 174), so one output contains two V9 records with different provenance and no indication which governs.

**Evidence.** Live caller chain: `scripts/validity-gates.ts#main (--self-check)` (lines 71-75) → `runSelfCheck` → `capabilityEnforcementReport({declaredToolsOnly:true})` (line 170) → `capabilities.pass` → `pass` (line 191). P0 observed `pass:true`, `capabilities.pass:true`, `exposedSecrets:[]`, while `release.publishable:false`.

**Fix.** In `scripts/validity-gates.ts#runSelfCheck`, delete the stub call; set `const capabilities = evidence.v9` (after `collectAutomatedValidityEvidence()`) and compute `pass` as `harnesses… && evidence.v9?.pass === true && validityReleaseReport(evidence).publishable`. Add a regression asserting that a self-check whose `evidence.v9.pass` is false cannot set the headline pass true.

## F2 CRITICAL: V9 gate trusts a stub boolean

**Finding.** `src/farmbench/validity/gates.ts#evaluateSecurity` (lines 460-472) only checks three supplied fields and has no verifier. `ValidityVerifiers` (lines 89-97) covers V1 and V3 only. A stub `SecurityGateEvidence` record therefore passes V9 even while a real secret sits in a public payload the gate never scans. This contradicts `lat.md/validity.md#Independent verifiers` (gates must recompute evidence) and `lat.md/design-decisions.md#Gameability resistance` (a stub record must not pass V9).

**Evidence.** Caller chain: `scripts/validity-gates.ts#main (evidence file / --collect)` → `validityReleaseReport` → `evaluateValidityGates` → `evaluateSecurity` (gates.ts:461-472) → trusts `declaredToolsOnly`/empty arrays. P2 stage 7: `evaluateValidityGates({v9:{declaredToolsOnly:true,forbiddenCapabilities:[],exposedSecrets:[]}})` returned V9 `pass:true` with the real secret in an unscanned payload. P3: the same through the CLI (`V9 pass=true`, `publishable=false`).

**Fix.** Add `verifySecurity?: () => {declaredToolsOnly:boolean; forbiddenCapabilities:readonly string[]; exposedSecrets:readonly string[]; measured:true} | null` to `ValidityVerifiers`; in `evaluateValidityGates`, call it for V9 and fail closed when absent/null. Require `SecurityGateEvidence` to carry `measured:true` plus the measured arrays; reject bare-boolean records at parse time. Regression: stub record with an exposed secret must yield V9 `pass:false` and `publishable:false`.

## F3 HIGH: Declared and exposed lists share one source

**Finding.** `src/farmbench/tools/registry.ts#exportToolSchemas` is implemented as `providerVisibleTools().map(...)` (line 571). The `--collect` boundary measurement in `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` (lines 122-123) takes `declaredTools` from `providerVisibleTools()` and `exposedTools` from `exportToolSchemas()`. The comparator in `src/farmbench/validity/capabilities.ts#measureToolBoundary` therefore compares a list with a projection of itself and can never report an undeclared tool. The capability-matrix probes `probeNoSystemTools` / `probeNoOracleTools` (capabilities.ts:23-39, 56-79) similarly regex-scan names/descriptions only.

**Evidence.** Caller chain: `scripts/validity-gates.ts#runCollection` (line 287) → `collectAutomatedValidityEvidence` (evidence.ts:122-135) → `capabilityEnforcementReport` → `measureToolBoundary` → `exportToolSchemas` → `providerVisibleTools`. P2 stage 2: 403 declared, 403 exposed, 0 placeholders, `declaredEqualsExposed:true`; stage 3: real measurement `{declaredToolsOnly:true,undeclared:[],missing:[]}`, while an injected `__undeclared_probe_tool__` is detected — proving the comparator works but the shipped inputs cannot trigger it. P2 season: an undeclared tool call is rejected at dispatch (`UNKNOWN_TOOL`), but that rejection is not V9 evidence.

**Fix.** Source `declaredTools` from an independent, operator-reviewed allowlist (pin the 403 names in `src/farmbench/api-manifest.json` or a dedicated `tool-allowlist.json`, validated at build time) and keep `exposedTools = exportToolSchemas().map(s => s.name)`. Populate `ToolBoundaryMeasurement.undeclared/missing` into `SecurityGateEvidence`. Add a unit test that injects an undeclared schema and asserts V9 fails closed.

## F4 HIGH: Secret scan never receives real secrets or payloads

**Finding.** `src/farmbench/validity/capabilities.ts#secretExposureScan` is correct but unwired. `capabilityEnforcementReport` defaults both `publicPayloads` and `secrets` to `[]` (capabilities.ts:241-244); `collectAutomatedValidityEvidence` forwards them only if a caller supplies them (evidence.ts:133-134); neither `runCollection` (script line 287) nor `runSelfCheck` (line 170) supplies them. Consequently `exposedSecrets` is unconditionally empty in all shipped evidence.

**Evidence.** Caller chain: `scripts/validity-gates.ts#runSelfCheck`/`runCollection` → (`collectAutomatedValidityEvidence`) → `capabilityEnforcementReport({publicPayloads:[], secrets:[]})` → `secretExposureScan([], [])`. P2 stage 5: identical payload with real secret `sk-probe-REAL-SECRET-9f3a21c7bb` → `stubWithSecretNoScan.pass:true`, `stubWithSecretScanned.exposedSecrets:[secret], pass:false`, `directScan:[secret]`. P0/P1/P2 stage 8 all show `exposedSecrets:[]`.

**Fix.** In `scripts/validity-gates.ts#runCollection`, collect real public payloads (observation/prompt/result/telemetry samples from the run being published) and real secret values from validated settings, and pass `{secrets, publicPayloads}` into `collectAutomatedValidityEvidence`. In `capabilityEnforcementReport`, fail closed when `publicPayloads.length > 0 && secrets.length === 0`. Add a CLI flag `--public-payload <file>` / `--secret-value <value>` so the scan can be exercised without committing credentials.

## F5 HIGH: Seed disclosure and parity helpers have no release caller

**Finding.** `src/farmbench/validity/disclosure.ts#assertSeedDisclosure`, `#buildSeedDisclosure`, `#promptParityGate`, and `#assertFairnessSettings` are published but have no caller in `src/` or `scripts/`; the first three are referenced only by tests. `scripts/unused-exports-baseline.json:230-233` lists `assertFairnessSettings`, `secretExposureScan`, `assertCapabilitiesDenied`, and `capabilityMatrix` as accepted unused exports. The underlying `verifySeasonSeed`, `containsSeasonSeed`, `commitSeasonSeed`, `comparePromptParity`, and `assertPublicArtifactDisclosesNoSeed` are referenced only from inside `disclosure.ts`. No release path can be blocked by a leaked seed, broken commitment, or divergent prompt.

**Evidence.** Caller-chain probe over `src/` + `scripts/`: zero callers for the four named disclosure symbols (baseline file lines 230-233 confirms accepted non-use). P2 stage 6: `buildSeedDisclosure('1','probe-salt')` + `assertSeedDisclosure` → `{commitmentValid:true, seedAbsent:true, pass:true}`; `promptParityGate` on identical transcripts → `pass:true` — the helpers work, so the defect is missing wiring, not implementation.

**Fix.** Extend `SecurityGateEvidence` with `seedDisclosure` and `promptParity` reports; in `scripts/validity-gates.ts#runCollection`, add `--seed <seed>` and build the disclosure from the operator seed plus real artifact payloads, and build parity from two adapter transcripts via `promptParityGate`. Fail closed when either report is absent or `pass:false`. Wire `assertFairnessSettings` into the V1 evidence collector.

## F6 MEDIUM: Schema probe scans token names, not values

**Finding.** `src/farmbench/validity/capabilities.ts#SECRET_TOKENS` (lines 14-20) and `probeNoSecretSchemas` (lines 41-54) search exported schemas for variable names such as `OPENROUTER_API_KEY` and `rawSeed`. A real credential value embedded in a schema or public payload would not match. `secretExposureScan`'s own contract requires real values, so the matrix probe under-tests the same boundary.

**Evidence.** Caller chain: `capabilities.ts#capabilityMatrix` (line 84) → `probeNoSecretSchemas` (lines 42-54) → `capabilityEnforcementReport` (line 237) → V9 evidence → `evaluateSecurity`. P2 stage 5 shows value-based scanning works only when a value is explicitly supplied; P0/P1 show the matrix reports `forbiddenCapabilities:[]` with no value scan ever performed.

**Fix.** Change `probeNoSecretSchemas` to accept real secret values and call `secretExposureScan([JSON.stringify(exportToolSchemas())], secrets)`; keep the name-token check as a secondary diagnostic. Pass the same `secrets` list used by F4 so the matrix and the V9 record cannot disagree.

## F7 MEDIUM: Preflight aggregation is dead and boolean-driven

**Finding.** `src/farmbench/validity/capabilities.ts#aggregatePreflightChecks` (lines 139-191) takes `declaredToolsOnly` as a caller-supplied boolean and forwards it to the stub `capabilityEnforcementReport` form (lines 168-170). Its only callers are tests. Adapter preflight (`providers/preflight.ts#preflightProvider`) is documented as part of the capability surface (`lat.md/validity-evidence.md#Capabilities and disclosure`), but no release path folds its result into V9 evidence.

**Evidence.** Caller-chain probe: only `tests/unit/validity/scoring-validity.test.ts` references `aggregatePreflightChecks` (lines 519, 529); no `src/` or `scripts/` caller. P2 stage 5 shows the forwarded boolean form bypasses measurement and secret scanning.

**Fix.** Replace the boolean with `declaredTools`/`exposedTools` and call `capabilityEnforcementReport` with measured lists plus secrets; call `aggregatePreflightChecks` from `scripts/validity-gates.ts#runCollection` using the provider preflight result (or from `providers/preflight.ts#preflightProvider` at season start) and include the aggregation in V9 evidence.

## F8 MEDIUM: Release workflow never runs the validity gates

**Finding.** `scripts/release.ts#RELEASE_COMMANDS` (lines 28-41) runs release-metadata, `check-security.ts`, types, lint, architecture, catalog, golden, CLI help, and `smoke --seed 1`. It never runs `validity:gates`, so V9 (indeed all V1–V9 gates) cannot block even the dry-run release. The static `scripts/check-security.ts#auditSecurity` scans committed source for key patterns and logger redaction; it does not inspect runtime public payloads or the V9 record.

**Evidence.** Caller chain: `scripts/release.ts#runReleaseWorkflow` (lines 64-69) iterates `RELEASE_COMMANDS`; no entry invokes validity gates. P0/P1 show the gate tooling exists and produces V9 results but is not referenced by the release path.

**Fix.** Add a blocking step to `RELEASE_COMMANDS`: `{name:'validity-gates', command:['bun','run','validity:gates','--','--collect','--out','dist/validity-evidence.json','--pretty']}`, and have `runReleaseWorkflow` require `validityEvidenceComplete(JSON.parse(...))` before `ok:true`. Ensure the collector is supplied the disclosure/secret inputs from F4/F5 so it can actually fail.

## F9 LOW: Self-check pass is not a publish signal

**Finding.** `scripts/validity-gates.ts#runSelfCheck` returns `{pass:true, release:{publishable:false}}` in the observed run. The field name invites an agent or CI job to read `pass` as "safe to publish", while V1–V5 and V8 are absent. This is a documentation/semantics defect rather than a security bypass, but it directly affects what the agent believes V9 proved.

**Evidence.** Live caller chain: `scripts/validity-gates.ts#main (--self-check)` (lines 71-75) → `runSelfCheck` → `pass` (lines 186-193) vs `release = validityReleaseReport(evidence)` (line 175). P0 observed exactly this split; P1 `--collect` correctly exits 1 with `missing:[V1,V2,V3,V4,V5,V8]`.

**Fix.** Rename `pass` to `harnessesPass`, keep `release` unchanged, and add `publishable: release.publishable` at the top level; update the script USAGE text to state that self-check does not authorize publication.

## Verified working (no fix needed)

- Full seed-1 season through the public dispatcher: 1460 ticks, 1464 tool calls, 0 rejected, observations at days 1/180/365, final NAV 21,175,513 cents (P2).
- Four-phase clock and reflection/phase gate: `end_phase`×3 → reflection, `end_day` clears it, 4th `end_phase` rejected `PHASE_NOT_ALLOWED` (P4).
- Dispatcher rejects an undeclared tool with `UNKNOWN_TOOL` (P2 season) — but this is not surfaced as V9 evidence (F3).
- `capabilityEnforcementReport`, `measureToolBoundary`, `secretExposureScan`, `assertSeedDisclosure`, `buildSeedDisclosure`, `promptParityGate` are all correct in isolation (P2 stages 3/5/6); the findings are about wiring, not arithmetic.
- Missing evidence sections fail closed in the gate evaluator (P0/P1: V1–V5, V8).
