# Verification

Re-derived on 2026-12-30 against the current `src/`, `scripts/` and `lat.md/` tree. Probes were run with Bun from the repo root; no model provider was invoked.

## Source anchors checked

| Anchor | Resolved | Live caller chain observed |
|---|---|---|
| `src/farmbench/validity/evidence.ts#buildValidityEvidence` (119) | yes | `publish-gate.ts#evidenceFromInput` (293), `evidence.ts#collectAutomatedValidityEvidence` (501/511) |
| `src/farmbench/validity/evidence.ts#normalizeEvidenceInput` (305) | yes | `publish-gate.ts:294` |
| `src/farmbench/validity/evidence.ts#validityEvidenceComplete` (430) | yes | only `publish-gate.ts:130`; feeds `allowed` (198) |
| `src/farmbench/validity/evidence.ts#missingEvidenceSections` (442) | yes | only `scripts/validity-gates.ts:726` (artifact/stdout, not decision) |
| `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` (471) | yes | `scripts/validity-gates.ts:679` (collect), `:390` (self-check) |
| `src/farmbench/validity/gates.ts#ValidityEvidence` (277) | yes | all sections optional; `evaluateValidityGates` (566) uses `missing()` |
| `src/farmbench/validity/gates.ts#evaluateGolden` (1033) | yes | `evaluateValidityGates` (627) — no verifier |
| `src/farmbench/validity/gates.ts#validityReleaseReport` (702) | yes | `publish-gate.ts:129`, `scripts/validity-gates.ts:708`, `season/cli.ts:323` |
| `scripts/validity-gates.ts#runCollection` (604) | yes | `main` (120) via `--collect`; caller `scripts/release.ts:143-159` |
| `scripts/release.ts#runReleaseWorkflow` (198) | yes | `scripts/release.ts:575` |
| `src/farmbench/validity/engine-exploits.ts#collectEngineExploitEvidence` (67) | yes | `collectExecutedCoverageEvidence` (`evidence.ts:254`) — probe fails |
| `src/farmbench/tools/registry/observe.ts#get_validity_status` (385) | yes | agent dispatcher seed `1` |

## Docs read

- `lat.md/validity-evidence.md#Automated evidence assembly`, `#Baselines`, `#Coverage and methodology`
- `lat.md/validity.md#Publication gates`, `#Publication and validity`, `#Default and strict publication profiles`
- `README.md` (root); non-test `lat.md` files only; no `plans/`, `deferred/`, `lat.md/tests/**`.

## Probe log (fixed-seed / script)

1. **Seed-1 dispatcher surface** (`probe-seed1-surface.ts`):
   `createRun({seed:'1'})` → `get_validity_status` → `OK`; `gateIds` = `strictGateIds` = V1..V13; `mandatoryGateIds` absent; `exportToolSchemas()` evidence-named tools = `["get_validity_status"]`.
2. **Partial assembly** (`probe-assembly.ts`):
   `buildValidityEvidence({outcomes:[...]})` → keys `["v2"]`;
   `validityEvidenceComplete(partial)` = `false`; `missingEvidenceSections(partial)` = `["V1","V2","V3","V4","V5","V8","V9","V13"]` (11 with verifiers).
3. **Automated collection** (`probe-assembly.ts`):
   `collectAutomatedValidityEvidence({})` → keys `["v6","v7","v9","v13","catalogProvenance"]`;
   with `collectDeterministicChecks:false` → `["catalogProvenance"]`.
4. **Collect with empty base** (`probes/collect-empty.out.json`, 18m32s, exit 1):
   `publishable:false`; `verifiersSatisfied:false`; V6/V7/V9/V11 pass; V1–V5/V8 "required evidence was not supplied"; V13 `false` `executed=mismatch`;
   `missing:["V1","V2","V3","V4","V5","V8","V13"]`; evidence keys `v6,v7,v9,v13,catalogProvenance`; `performanceParity.pass:true`.
5. **Publish the collected evidence** (`probes/evidence-from-collect-empty.json`):
   `farmbench publish` exit 1; `allowed:false`; `evidenceComplete:false`; `reason:"gates failed: V1,V2,V3,V4,V5,V8,V13,V10,V11"`.
6. **`--base` v12 rejection**:
   `bun scripts/validity-gates.ts --collect --base probes/base-v12.json` → `Unable to read base validity evidence: unsupported key in --base evidence: v12`, exit 1.
7. **V7 forged dominance** (`probe-v7.ts`):
   supplied `{strategies:4,seeds:4,obviousRiskFreeDominant:false}` → V7 `pass:false`, `recomputed=mismatch`; live `{strategies:23,seeds:4,obviousRiskFreeDominant:false}`; matching value → `pass:true`.
8. **V4 empty golden** :
   `buildValidityEvidence({golden:{}})` and `{golden:{anythingAtAll:true}}` → V4 `pass:true`, full-coverage evidence string.
9. **Near-complete bundle, only V12 absent** (`probe-only-v12-missing.ts`):
   12/13 gates pass; `publishable:false`; `STRICT_PASSING:false`; `MISSING_SECTIONS []`; `validityEvidenceComplete:false`.
10. **Engine exploit probe**:
    `collectEngineExploitEvidence()` → `engine_financed_purchase` `marginHeld:false`, `unexpected buy result: DUPLICATE_EQUIPMENT`; 3/4 pass.
11. **Direct dispatcher check**:
    seed `validity-engine-exploits`, `buy_machine({equipmentId:'planter_8row',financed:true})` → `DUPLICATE_EQUIPMENT` (opening state owns `M-1`).

Artifacts stored in `probes/`: `base-empty.json`, `base-v12.json`, `collect-empty.out.json`, `evidence-collected-no-external.json`, `evidence-from-collect-empty.json`.

## Not observed

- No full 365-day season replay was run; the evidence-assembly loop is an ops/CLI surface with no in-season tool, so a 365-day run would not exercise it.
- A full `scripts/release.ts#runReleaseWorkflow` was not executed: the workspace is intentionally dirty (this report) and the workflow can be shown by source + the probes to stop at the missing `dist/validity-evidence-input.json` and the deterministic V13/V12 failures.
- No live model provider was called (not authorized for this audit).

## Summary

- Disproved suspicion: `--base` cannot replace the live V7 dominance sweep (verifier mismatch).
- Confirmed critical blockers: V12 unreachable in `--collect`, V13 live executed coverage red, missing `dist/validity-evidence-input.json` producer.
- Confirmed evidence-integrity hole: V4 accepts `{}` via `--base`.

---

## Post-implementation verification (2027-01-01)

Commands were run from the repo root against the fixed tree. Only narrow checks were used (no full test suite, no golden regeneration).

| Command | Result |
|---|---|
| `bun test tests/unit/validity/evidence-assembly-completeness.test.ts` | PASS — 5 tests (partial V1 throw; `v12`/`nightly` accepted + unknown key rejected; V4 rejects `{}`/arbitrary map; `missingEvidenceSections` names absent V12 + default profile; forged V7 mismatch) |
| `bun test tests/unit/validity/mandatory-gates-fail-closed.test.ts` | PASS — 4 tests |
| `bun test tests/unit/validity/engine-executed-exploits.test.ts -t "engine exploit evidence"` | PASS — `collectEngineExploitEvidence` 4/4 `marginHeld` |
| `bun test tests/unit/validity/validity-gates.test.ts -t "V10-V12"` | PASS |
| `bun test tests/unit/validity/validity-gates.test.ts -t "requireAllGates"` | PASS |
| `bunx tsc --noEmit` | PASS (exit 0) |
| `bunx biome check --write <touched files>` | Clean (only pre-existing warnings on `rerunFailed` optional-chain) |
| `collectEngineExploitEvidence()` direct probe | 4/4 `marginHeld:true`, `confirmedScoreBreaking:0` |
| `bun scripts/validity-gates.ts --collect --base /tmp/base-v12-impl.json` | exit 1 in 2.8s with `Validity evidence cannot reach the strict profile; absent sections: V1, V2, V3, V4, V5, V8, V10` — V12 accepted, fast fail before expensive sweeps |
| `bun scripts/validity-gates.ts --collect --base /tmp/base-bogus.json` | exit 1 with `unsupported key in validity evidence: bogusKey` |
| Seed-`1` dispatcher `get_validity_status` | `OK`; `mandatoryGateIds=["V1".."V9","V13"]`, `conditionalGateIds=["V10","V11","V12"]`, `evidenceAssemblyNote` present |
| `lat check` | 310 pre-existing repo-wide errors (unchanged); the removed `#STRICT_RELEASE_GATE_IDS` re-export link in the edited validity.md profile paragraph was repointed to `gate-ids.ts`; no new errors attributable to the edited validity/validity-evidence/tool-catalog sections |

### One pre-existing failure observed (not caused by this work)

`bun test tests/unit/validity/release-verifiers.test.ts` → 12 pass / 1 fail: `publish gate accepts an injected lightweight harness` expects `V11.pass === true`, but the concurrent baseline-recompute change makes `evaluatePublicationGate` pass `baseline.pass === false` into `createProductionVerifiers` even when no `--baseline` was supplied, poisoning the nightly `baselinePass`. That test's expectation and the baseline poisoning are outside the evidence-assembly-completeness findings and were left untouched to avoid colliding with the baseline-recompute work.

### Not run

- A full `--collect` with every externally supplied section (multi-minute nightly/performance profile) was not executed; its components were verified individually.
- No golden hashes, reference-year output, or API manifest were regenerated. `src/farmbench/api-manifest.json` is now stale for `MANDATORY_GATE_IDS` and the expanded `get_validity_status` payload; regenerate with `bun run api:manifest` when permitted.

### Environment-limited release tests

`bun test tests/unit/scripts/security-release.test.ts` → 4 pass / 2 fail. Both failures happen in `readRevision` (`git status --porcelain --untracked-files=normal`) with `fatal: not a git repository ... GIT_DISCOVERY_ACROSS_FILESYSTEM not set` before any `RELEASE_COMMANDS` step runs; `release-check` itself passed. This is an environment sandbox limitation, not a regression from `resolveReleaseCommand`.
