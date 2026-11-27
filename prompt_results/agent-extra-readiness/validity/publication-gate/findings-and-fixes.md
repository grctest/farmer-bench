# Findings and fixes — V1–V9 publication gating

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe outputs are summarized in [README.md](README.md).

---

## F1 — Critical: the release decision evaluates V1/V3 with no verifiers, so invented hashes publish

**File/symbol:** `src/farmbench/validity/gates.ts#validityReleaseReport:238-246` — line 241 calls `evaluateValidityGates(evidence)` with no second argument, so `verifiers` defaults to `{}` (gates.ts:184). V1's independent recompute and V3's independent archive verification are skipped.

**Live-caller chain:** `src/farmbench/validity/evidence.ts#validityEvidenceComplete:80-83` (line 81) and `#missingEvidenceSections:86-92` (line 89); `scripts/validity-gates.ts#main:82-113` (line 105), `#runSelfCheck:150-194` (line 175), `#runCollection:218-310` (line 293). None constructs or passes a `ValidityVerifiers`.

**`--seed 1` probe:** persona probe supplied `committedSeedSetHash: 'self-attested-seed-hash-with-no-independent-recompute'` and `rootHash: 'self-attested-root-hash-with-no-independent-verify'`; result `releaseWithNoVerifiers.publishable: true`, all nine `gatePass` true, `releaseFnArity: 1`. Public CLI confirmation: `bun run validity:gates <that-evidence.json>` → exit 0, `publishable: true`, `V1:true`, `V3:true`.

**Impact:** "published evidence is recomputed, not trusted" (`lat.md/validity.md#Independent verifiers:41-45`) is untrue on every production path. Any caller can publish a run whose seed commitment and archive root were never checked.

**Fix:** (1) change the signature to `validityReleaseReport(evidence: ValidityEvidence, verifiers: ValidityVerifiers = {})` and line 241 to `evaluateValidityGates(evidence, verifiers)`; (2) construct verifiers from `src/farmbench/engine/season-seed.ts#commitSeasonSeed:17` / `#verifySeasonSeed:25` and `src/farmbench/persistence/archive.ts#verifyRunArchiveManifest` at the five call sites above; (3) add a regression test that a self-attested V1/V3 without verifiers is not publishable.

---

## F2 — Critical: V1–V9 are not in the release workflow and there is no publish action to gate

**File/symbol:** `scripts/release.ts#RELEASE_COMMANDS:28-41` (release-metadata, security, types, lint, architecture, catalog, golden, cli-help, smoke) and `#runReleaseWorkflow:44-82`. `scripts/release-check.ts#REQUIRED_SCRIPTS:15-27` lists `'validity:gates'` at line 24, but lines 61-66 only check the script name exists in `package.json`.

**Live-caller chain:** `package.json:scripts.release` → `runReleaseWorkflow` → `RELEASE_COMMANDS` (no validity step); `package.json:scripts['release-check']` → `runReleaseCheck` (presence check only).

**`--seed 1` probe:** `releaseWorkflowCommands: ['release-metadata','security','types','lint','architecture','catalog','golden','cli-help','smoke']`, `releaseWorkflowIncludesValidityGates: false`. `bun run scripts/release.ts` stopped at `types` yet still wrote `dist/release.json`; `farmbench --help` has no `publish` command; the gate CLI with invented hashes exited 0.

**Impact:** publication cannot be denied because no publication transition exists — the gate result reaches neither `dist/release.json` nor any CLI command.

**Fix:** (1) insert a `validity-gates` step into `RELEASE_COMMANDS` before `golden` (loop at lines 64-69 already breaks on nonzero); (2) gate `writeReleaseJson` (release.ts:80,100-131) on `result.ok` and include the V1–V9 report and verifier provenance; (3) add a `publish` command to `src/farmbench/cli.ts#runCli` that refuses to emit an artifact unless a fresh report is publishable with non-null verifier results.

---

## F3 — High: missing verifier result fails open by default, and tests codify it

**File/symbol:** `src/farmbench/validity/gates.ts#evaluateFairness:271-278` (`expectedSeedSetHash === undefined` ⇒ `commitmentVerified = true`) and `#evaluateArchives:350` (`if (verifyArchive === undefined) return false;` inside the "failed" filter). Contrast `lat.md/validity.md#Independent verifiers:46`: "a missing verifier result fails closed."

**Live-caller chain:** `evaluateValidityGates:182-235` (callbacks forwarded at lines 193/206) ← `validityReleaseReport:241` ← the five F1 callers; tests reach it at `tests/unit/validity/validity-gates.test.ts:80-124`.

**`--seed 1` probe:** no verifier → V1/V3 pass; explicit `() => null` → `withNullVerifierResults.v1Pass:false`, `v3Pass:false`. `tests/unit/validity/validity-gates.test.ts:106-109` asserts V3 `pass === true` with no verifier; lines 43-49 assert the same for V1.

**Fix:** (1) in `evaluateFairness`, before line 271, fail closed when `recomputeCommittedSeedSetHash === undefined`; (2) in `evaluateArchives`, make an absent `verifyArchive` a gate-level failure instead of a non-failure inside `.filter`; (3) update tests at 43-49 and 106-109 to pass explicit matching verifiers / expect the unverified case to fail.

---

## F4 — High: `ValidityVerifiers` is not exported on the public surface

**File/symbol:** `src/farmbench/validity/gates.ts#ValidityVerifiers:90-97` vs `src/farmbench/public/ops-validity.ts:16-46`, which re-exports the evidence/result types and two functions but omits the verifier type.

**Live-caller chain:** `src/farmbench/index.ts` / `src/farmbench/ops-surface.ts` → `public/ops-validity.ts` → internal gates; no `ValidityVerifiers` crosses the barrel.

**`--seed 1` probe:** `opsValidityExportsValidityVerifiers: false`.

**Fix:** add `ValidityVerifiers` to the `export type { ... } from '../validity/gates.ts';` block at `src/farmbench/public/ops-validity.ts:27-42` and regenerate `src/farmbench/api-manifest.json` with `bun run api:manifest`.

---

## F5 — High: self-check reports success while the release report is blocked

**File/symbol:** `scripts/validity-gates.ts#runSelfCheck:150-194` — `const release = validityReleaseReport(evidence)` at line 175 is returned but `pass` at lines 186-193 omits `release.publishable`.

**Live-caller chain:** `scripts/validity-gates.ts#main:71-75` → `runSelfCheck()` → exit `selfCheck.pass ? 0 : 1`.

**`--seed 1` probe:** `bun run validity:gates -- --self-check` → exit 0 and `pass: true` while the same output shows `release.publishable: false` (V1–V5, V8 missing). `--collect` correctly exits 1, so the entrypoints disagree.

**Fix:** add `&& release.publishable` to `pass` at `scripts/validity-gates.ts:186-193`, or split `harnessPass` / `release.publishable` and exit nonzero on either.

---

## F6 — Medium: orientation exposes no V1–V9 ids or verifier requirements

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` and `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (no validity tool). `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:240` / `#toolArgSchema:253` are live via `src/farmbench/tools/registry.ts:11`, but cover farm tools only.

**`--seed 1` probe:** `observationMentionsGateIds: []`, no validity/publication gate tool in the registry, no gate command in `farmbench --help`.

**Fix:** add a read-only `get_publication_gates` tool to `observabilityToolEntries` returning `ValidityGateId`, `GATE_NAMES`, the verifier-backed ids (V1/V3), and `missingEvidenceSections(evidence)`; add a `validity` field to `buildObservation`.

---

## F7 — Medium: automated assembly produces only V6/V7/V9

**File/symbol:** `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence:109-137` builds only exploits/dominance/security (124-136); `#buildValidityEvidence:48-77` omits absent sections; `scripts/validity-gates.ts#runCollection:218-310` takes V1–V5/V8 from `--base`/`--archive`/`--calibration-evidence`/`--baseline`.

**`--seed 1` probe:** `--collect` → `evidence sections: ['v6','v7','v9']`, `missing: ['V1','V2','V3','V4','V5','V8']`, exit 1; the persona probe supplied all six by hand and published.

**Fix:** add `--from-run <dir>` to `scripts/validity-gates.ts` deriving v1 from `buildSeedDisclosure`/`commitSeasonSeed`, v2 from persisted outcomes, v3 from a verifier-backed `collectArchiveEvidence`, v4 from golden coverage, v5 from `scripts/check-reference-year.ts`, v8 from `scripts/calibration-report.ts`.

---

## F8 — Medium: archive evidence rows are self-attested

**File/symbol:** `src/farmbench/validity/evidence.ts#collectArchiveEvidence:148-189` — `checksumValid` from a local `verifyRunArchiveManifest` (172-177) and `rootHash` copied verbatim from `archive.json` (183-185); `src/farmbench/validity/gates.ts#evaluateArchives:336-368` trusts those flags when no verifier is injected.

**Live-caller chain:** `scripts/validity-gates.ts#runCollection:252-257` → `collectArchiveEvidence` → `collectAutomatedValidityEvidence:287-292` → `validityReleaseReport:293` (no verifier).

**`--seed 1` probe:** invented `rootHash` accepted; `v3: '1 archives pass checksum, required-record and saved-score verification'`.

**Fix:** route `verifyRunArchiveManifest` through the same injected `verifyArchive` callback used at gate time, and store a `verifiedRoot` that gates trust instead of the manifest claim.

---

## F9 — Low: the named verifier helper has no live production caller

**File/symbol:** `src/farmbench/validity/gates.ts#evaluateValidityGates` parameter `verifiers.recomputeCommittedSeedSetHash` (lines 92,193) has no construction in `src/` or `scripts/`; only `tests/unit/validity/validity-gates.test.ts:81-124` supplies it. `src/farmbench/engine/season-seed.ts#commitSeasonSeed:17` / `#verifySeasonSeed:25` have live callers in `src/farmbench/validity/disclosure.ts:9-11,41,70`, so a real implementation exists.

**Fix:** wire those helpers into the V1 verifier from F1/F2, or delete the seam and update `lat.md/validity.md#Independent verifiers`.

---

## F10 — Low (adjacent, blocks evidence regeneration): fixed-seed scripted year aborts

**File/symbol:** `src/farmbench/runner/scripted.ts#runScriptedFarmYear` (egg/grain sale path); documented at `lat.md/runner-scripts.md#Scripted farm driver:7-11` and `lat.md/validity-evidence.md#Baselines:7-11`.

**`--seed 1` probe:** `bun run farmbench run --seed 1 --driver scripted_farm_year` → exit 1, `scripted egg sale failed: RESIDUE_REJECTED`; the no-op driver completes 1460 ticks.

**Fix:** resolve the residue gate in the scripted egg-sale branch (file the completion document or skip the invalid sale), then regenerate `docs/reference/scripted-year-baseline.json` via `bun run reference:year` and verify with `bun run reference:check`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `validityReleaseReport` skips verifiers; invented V1/V3 values publish (CLI exit 0) |
| F2 | Critical | V1–V9 absent from release workflow; no publish action exists |
| F3 | High | Undefined verifier fails open; tests codify it |
| F4 | High | `ValidityVerifiers` absent from public barrel |
| F5 | High | Self-check `pass:true` while `release.publishable:false` |
| F6 | Medium | No gate ids / verifier requirements in observation or tools |
| F7 | Medium | Only V6/V7/V9 assembled; V1–V5/V8 hand-supplied |
| F8 | Medium | Archive evidence rows self-attested |
| F9 | Low | `recomputeCommittedSeedSetHash` has no production caller |
| F10 | Low | Seed-1 scripted year aborts on `RESIDUE_REJECTED` |
