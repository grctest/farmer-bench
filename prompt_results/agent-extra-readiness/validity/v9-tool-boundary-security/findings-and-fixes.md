# Findings and fixes

Severity-ranked findings for the V9 tool-boundary-security farmer audit, 2026-12-30, seed 1. Each finding cites a file/symbol plus its live caller chain, or a fixed-seed probe under `probes/`.

Evidence classes: `runtime-probed` (fixed-seed script/CLI) and `source-verified` (caller-chain trace).

---

## F1 — Critical — V9's secret scan is vacuous on the release path

**Evidence:** `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport` calls `secretExposureScan(input.publicPayloads ?? [], input.secrets ?? [])`; with an empty `secrets` list the scan cannot return a match, even when a real credential is in `publicPayloads`.

Caller chain:
- `scripts/release.ts#RELEASE_COMMANDS` → `validity:gates -- --collect …` → `scripts/validity-gates.ts#runCollection` → `collectAutomatedValidityEvidence` and `createProductionVerifiers({ ...productionInputFromArgs(args) })`, neither of which receives `--secret`; the release command never supplies it.
- `scripts/release.ts#RELEASE_COMMANDS` → `farmbench publish --evidence …` → `src/farmbench/validity/publish-gate.ts#verifierInputFromArgs` → `secrets = argumentValues(args, '--secret')` (empty by default) → `createProductionVerifiers` → `capabilityEnforcementReport`.
- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` fallback `capabilityEnforcementReport({}).authorityLiveness` — empty scan.

Probes:
- `probes/probe-04-secret-scan.seed1.out`: `reportDefault.exposedSecrets = []`, `reportDefault.pass = true` for a payload containing `sk-probe-v9-canary-9f3a1c7e`.
- `probes/cli-stub-v9-payload-no-secret.out`: V9 `pass: true` with the secret in `--public-payload`.
- `probes/cli-stub-v9-payload-with-secret.out`: V9 `pass: false` only when `--secret` is also passed.

**Impact:** A leaked credential in a published artifact cannot fail V9 on any release path.

**Fix:**
- `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`: default `secrets` to the configured credential values (`process.env['OPENROUTER_API_KEY']`, non-empty) and `publicPayloads` to the artifacts being gated; fail closed when both are empty.
- `src/farmbench/validity/capabilities.ts#CapabilityEnforcementReport` / `#evaluateSecurity` (`gates.ts`): add `secretsScanned` and `payloadsScanned` to the record and require both `> 0` for `pass`.
- `scripts/release.ts#RELEASE_COMMANDS`: pass `--secret`/`--public-payload` (or make the release derive them from the environment) into both `validity:gates --collect` and `farmbench publish`.

---

## F2 — High — the tool-boundary measurement compares a list to itself

**Evidence:** `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` (lines ~512–518) and `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (lines ~128–133) both compute:
```ts
declaredTools = providerVisibleTools().map(t => t.name)
exposedTools  = exportToolSchemas().map(s => s.name)
```
`exportToolSchemas()` is `providerVisibleTools().map(...)` (`src/farmbench/tools/registry.ts`), so `measureToolBoundary`'s `undeclared`/`missing` are always `[]`.

Probe: `probes/probe-03-boundary-measurement.seed1.out` → `live.identicalLists: true`, `declaredCount: 534`, `exposedCount: 534`, `declaredToolsOnly: true`; synthetic injection of `shell_exec` does fail, proving the helper works but the live inputs do not.

Test pin: `tests/unit/tools/tool-name-surface.test.ts` ("V9 boundary evidence is consistent") asserts the tautology.

**Impact:** An undeclared tool exposed to providers would not be detected by V9; the doc claim ("a constant would let an undeclared tool ship") is not met.

**Fix:**
- Compare `exportToolSchemas()` against an independent committed allowlist (regenerate and read `docs/reference/tools.json`, or add `tool-allowlist.json`); fail closed when the manifest is absent.
- Update `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`'s `verifySecurity` to recompute from that manifest rather than re-deriving from the registry.
- Replace the tautological test in `tests/unit/tools/tool-name-surface.test.ts` with a negative test that injects an extra tool and expects V9 to fail.

---

## F3 — High — seed-disclosure checks are not on any release path, and V12 cannot pass

**Evidence:**
- `src/farmbench/validity/disclosure.ts#evaluateDisclosureGate` is called only from `src/farmbench/validity/gates.ts#evaluateDisclosure` (V12); `#assertSeedDisclosure` and `#promptParityGate` are called only by `evaluateDisclosureGate`; `#buildSeedDisclosure` and `#assertFairnessSettings` have zero callers in `src/` or `scripts/`.
- No release step builds a `disclosure` section: `collectAutomatedValidityEvidence` never sets it; `scripts/validity-gates.ts#normalizeEvidenceBase` accepts only `v1…v10` section keys and does not include `disclosure` in `inputKeys` (`scripts/validity-gates.ts` lines ~461–490), so `--collect --base` cannot carry V12.
- `createProductionVerifiers` sets neither `verifyProfileParity` nor `requireProfileParity` (only `gates.ts` mentions them).
- `gates.ts#evaluateDisclosure` defaults `requireProfileParity = true`.

Probe: `probes/probe-06-seed-disclosure.seed1.out` → V12 with a disclosure section is `pass:false` (`profileParity=verifier missing`); `publishable` is `false` with and without the section.

**Impact:** `assertSeedDisclosure`/`promptParityGate` never run; a leaked seed or broken commitment cannot block a release; V12 can never pass, so `publishable` is permanently `false`.

**Fix:**
- `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`: add a `verifyProfileParity` that recomputes baseline vs perturbed canonical hashes, and a disclosure recomputation from the operator seed and public artifacts (without writing the seed into the artifact).
- `scripts/validity-gates.ts#runCollection`: build the `disclosure` section from `--season-seed` and the two transcripts; allow `v12`/`disclosure` in `normalizeEvidenceBase`.
- Decide whether V12 is mandatory: either emit it always or drop it from `STRICT_RELEASE_GATE_IDS`; the current combination guarantees no publish.

---

## F4 — High — the release path cannot publish at all, so V9's pass is unobservable

**Evidence (probe):** `probes/validity-gates-collect.out` reports `publishable: false`, `missing: [V1,V2,V3,V4,V5,V8,V13]`; `verifierResults.executedCoverage.engineExploitsComplete: false`; running `collectEngineExploitEvidence()` shows `engine_financed_purchase` → `marginHeld: false` (`unexpected buy result: DUPLICATE_EQUIPMENT`), `confirmedScoreBreaking: 1`.

`probes/validity-gates-selfcheck.out`: `harnessPass: false` (performance `tick: 3695ms > 50ms`, documented as provisional in `lat.md/validity.md#Calibration and performance`); `releasePublishable: false`.

**Impact:** Even a correctly failing V9 could not change a publish decision, and a season close never reaches `writeLeaderboardStrict`, so the one live seed-absence guard never runs.

**Fix:**
- Fix `src/farmbench/validity/engine-exploits.ts` (`engine_financed_purchase` probe setup/state) so the engine exploit executes and V13's executed coverage can be true.
- Adjust the tick performance budget (documented as provisional 50 ms) or the benchmark host load, so `harnessPass` can be true.
- In `src/farmbench/season/cli.ts`, run the seed-absence check on the report/leaderboard before consulting `release.publishable`.

---

## F5 — Medium — `capabilityEnforcementReport` still accepts a bare boolean

**Evidence:** `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport`:
```ts
const declaredToolsOnly = measured?.declaredToolsOnly ?? input.declaredToolsOnly ?? false;
```
`probes/probe-05-v9-record.seed1.out` → `bareBooleanReport: { declaredToolsOnly: true, pass: true }`.

`lat.md/validity-evidence.md#Capabilities and disclosure` claims "it requires both declared and exposed tool lists … (no boolean fallback)".

**Impact:** An API caller can ship a V9 record with no measurement; the documented fail-closed contract is not the implemented one.

**Fix:** remove the `input.declaredToolsOnly` fallback (throw or force `false` unless both lists are present) in `capabilities.ts#capabilityEnforcementReport`, and update `scripts/validity-gates.ts#runSelfCheck` which currently projects `evidence.v9` into `capabilities`.

---

## F6 — Medium — published helpers with no callers

**Evidence (source-verified, grep over `src/` and `scripts/`):**
- `src/farmbench/validity/disclosure.ts#buildSeedDisclosure` — 0 production callers (only `tests/unit/validity/scoring-validity.test.ts`).
- `src/farmbench/validity/disclosure.ts#assertFairnessSettings` — 0 callers anywhere.
- `src/farmbench/validity/capabilities.ts#assertCapabilitiesDenied` — 0 callers anywhere.
- None of these (nor `capabilityEnforcementReport`, `measureToolBoundary`, `secretExposureScan`, `assertSeedDisclosure`, `promptParityGate`) appear in `src/farmbench/validity/authority-map.ts#AUTHORITY_ENTRIES`, so the published liveness readout does not flag them.

**Fix:** either wire the helpers into the release path or delete them; add the V9/disclosure helpers to `AUTHORITY_ENTRIES` with an explicit class so `authorityLivenessGate` reports them.

---

## F7 — Medium — an agent cannot observe V9's live verdict

**Evidence:** `get_validity_status` (`src/farmbench/tools/registry/observe.ts`, line ~385) returns `GATE_IDS`, schema-rollout counts, advisory authority/provenance and a command string — no per-gate pass/evidence. `probes/probe-01-orientation.seed1.out` shows `validityStatus.data` has no V9 verdict field.

**Fix:** add a read-only `get_validity_gate_status` tool (or extend `get_validity_status`) returning the last collected `ValidityReleaseReport` `{ id, pass, evidence }` per gate, sourced from operator-collected evidence only (no model-visible secret material).

---

## F8 — Medium — `--collect --base` rejects V11/V12/V13/disclosure keys

**Evidence:** `scripts/validity-gates.ts#normalizeEvidenceBase` `sectionIds` is `v1…v10` and `inputKeys` omits `disclosure`, `nightly`, `coverage`, `authority`, `portableSeals`; passing a `v12` or `disclosure` key throws `unsupported key in --base evidence`.

**Impact:** Even an operator trying to supply disclosure evidence to `--collect` is refused.

**Fix:** widen `sectionIds` to `v1…v13` and `inputKeys` to the full `ValidityEvidenceInput` field list in `scripts/validity-gates.ts#normalizeEvidenceBase`.

---

## F9 — Low — capability probes miss provider-visible aliases

**Evidence:** `src/farmbench/validity/capabilities.ts#probeNoSystemTools` and `#probeNoOracleTools` iterate `listTools()` (`TOOL_REGISTRY`, 527 entries). The provider surface is `providerVisibleTools()` (534, including 7 alias entries). `probes/probe-02-declared-surface.seed1.out`: `aliasEntries: 7`.

**Fix:** iterate `providerVisibleTools()` in both probes so alias names and descriptions are scanned too.

---

## F10 — Low — V9 evidence string has no measurement counts

**Evidence:** `src/farmbench/validity/gates.ts#evaluateSecurity` renders `declaredToolsOnly=…; forbidden=…; secrets=…; verified=…`. `secrets=none` cannot distinguish "scanned zero" from "clean scan".

**Fix:** add `declared`/`exposed`/`secretsScanned`/`payloadsScanned` counts to `CapabilityEnforcementReport` and render them in the evidence string.

---

## F11 — Low — `--self-check` always exits non-zero on this host

**Evidence:** `probes/validity-gates-selfcheck.out`: `harnessPass: false` because `performance.failures = ["tick: 3695ms > 50ms"]`; `pass: false`; exit 1. `lat.md/validity.md#Calibration and performance` already notes the 1 m-grid tick is "far above the nominal 50 ms tick budget … a provisional guardrail".

**Impact:** An operator cannot distinguish a real harness regression from the known provisional budget.

**Fix:** recalibrate `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS` (tick) to a ×N p95 tolerance, or gate the provisional budget separately from `--self-check`'s exit code.

---

## F12 — Low — committed tools manifest drift

**Evidence:** `docs/reference/tools.json` has `toolCount: 526`; `probes/probe-02-declared-surface.seed1.out` reports `registered: 527`, `providerVisible: 534`.

**Fix:** regenerate with `bun run docs:tools` and (per F2) start reading the manifest from V9 so drift fails the gate instead of going unnoticed.

---

## F13 — Low — disclosure input requires the raw seed in the evidence file

**Evidence:** `src/farmbench/validity/disclosure.ts#SeedDisclosureInput` takes `seed` and `#assertSeedDisclosure` recomputes the commitment from it; `src/farmbench/validity/gates.ts#ValidityEvidence['disclosure'].input` therefore contains the raw seed if V12 evidence is authored. Nothing checks that the validity evidence artifact itself is seed-free.

**Fix:** change the V12 evidence shape to carry only the commitment and the salt digest, and have the verifier recompute from the operator-held `--season-seed`/`FARMBENCH_SEASON_SEED` (as V1 already does via `verifyCommitment` in `production-verifiers.ts`).

---

## Probe inventory

All probes live in `probes/` and were run with seed `1` unless noted:

- `probe-01-orientation.seed1.*` — what the agent sees at orientation
- `probe-02-declared-surface.seed1.*` — declared vs exposed tool lists
- `probe-03-boundary-measurement.seed1.*` — synthetic vs live boundary measurement
- `probe-04-secret-scan.seed1.*` — secret scan with/without secret values
- `probe-05-v9-record.seed1.*` — bare boolean vs measured V9 record
- `probe-06-seed-disclosure.seed1.*` — disclosure helpers and V12
- `probe-07-gate-evaluation.seed1.*` — V9 fail-closed matrix
- `probe-08-evidence-and-settlement.seed1.*` — stub V9 and real leak
- `stub-v9-evidence.json`, `cli-stub-v9-*.out/.err` — publication-gate CLI probes
- `validity-gates-selfcheck.out/.err`, `validity-gates-collect.out/.err` — full script runs

