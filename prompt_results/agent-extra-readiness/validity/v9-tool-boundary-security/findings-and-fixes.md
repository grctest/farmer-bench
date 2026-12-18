# Findings and fixes

Severity scheme: **Critical** = an exploitable defect that directly breaks the
benchmark contract; **High** = a release gate that cannot do its documented job
or a release path that cannot run; **Medium** = the evidence is lossy,
unobservable, or bypassable in a realistic operator flow; **Low** = dead code,
latent edge, or contract inconsistency.

Counts: Critical 0 · High 5 · Medium 7 · Low 5.

Every finding cites a file/symbol pair and its live-caller chain. No tests or
seasons were run; the evidence is static.

---

## H-1 · V9's secret-exposure scan is empty on every release path

**Severity:** High

**Claim.** The V9 secret scan is called with no secrets and no public payloads
by every release entry point, so `exposedSecrets` is always `[]` and a real
credential in a published payload cannot fail V9.

**Evidence chain.**
`scripts/release.ts#RELEASE_COMMANDS` (`scripts/release.ts:118-191`) →
`bun run validity:gates -- --collect …` (`release.ts:140-157`) →
`scripts/validity-gates.ts#runCollection` (`validity-gates.ts:588-709`) →
`src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`
(`production-verifiers.ts:112-119`) → `capabilityEnforcementReport` →
`secretExposureScan(input.publicPayloads ?? [], input.secrets ?? [])`
(`src/farmbench/validity/capabilities.ts:348-351`).

`scripts/validity-gates.ts#productionInputFromArgs`
(`validity-gates.ts:512-533`) never parses `--secret`/`--public-payload`, so
even when the operator supplies them (the same script parses them for the
evidence collector at `validity-gates.ts:571-585`) the *verifier* does not see
them. `publish-gate.ts#verifierInputFromArgs` does parse them
(`publish-gate.ts:233-240`), but `RELEASE_COMMANDS`' publish step passes
neither (`release.ts:158-170`).

**Effect.** A real secret in a public payload is undetected unless the operator
manually passes both the secret value and the payload on the publish command -
and even then, a supplied `security` section can suppress the evidence-side
scan (`src/farmbench/validity/evidence.ts:497-504`).

**Fix.**
1. Parse `--secret`/`--public-payload` in `productionInputFromArgs`, mirroring
   `secretScanInputFromArgs`.
2. Default the secret set to the configured credentials from
   `src/farmbench/settings.ts#loadSettings` (e.g. `OPENROUTER_API_KEY`,
   `OPENCODE_API_KEY`) and scan the artifacts the release already writes.
3. Reject an evidence file that supplies `security` together with scan inputs
   (or merge so a stub can never remove a measured hit).
4. Add a negative test: a payload containing a supplied secret must make
   `production.results.security.pass === false`.

---

## H-2 · The live declared-vs-exposed tool boundary is tautological

**Severity:** High

**Claim.** `measureToolBoundary` is correct in isolation, but every live caller
feeds it two projections of the same list, so `undeclared`, `missing` and
`declaredToolsOnly` can never be anything but `[]`, `[]`, `true`.

**Evidence chain.**
`src/farmbench/tools/registry.ts#providerVisibleTools` (`registry.ts:968-970`)
→ `src/farmbench/tools/registry.ts#exportToolSchemas`
(`registry.ts:1157-1218`, mapping at `registry.ts:1171`) →
`measureToolBoundary` (`src/farmbench/validity/capabilities.ts:289-302`),
called from `evidence.ts:488-489`, `production-verifiers.ts:113-114` and
`measureLiveToolBoundary` (`capabilities.ts:309-320`), whose callers are
`src/_elysia/app/src/routes/runs.ts:189` and
`tests/unit/tools/tool-name-surface.test.ts:66`.

**Effect.** V9's boundary half proves a code restatement. It cannot see an
adapter-injected tool, an alias admitted outside its phase, or a dispatch
allowlist divergence (`availableToolsForState`, `registry.ts:1053-1088`, is
never compared).

**Fix.** Compare independent sources: declared `providerVisibleTools()` versus
(a) the union over phases of `availableToolsForState(openingState, phase)` plus
admitted aliases, and/or (b) the actual `ProviderTool[]` from
`providerToolsForSession` (`src/farmbench/providers/prompt.ts:1070-1088`)
captured in a fixture. Add a negative test that mocks one side.

---

## H-3 · A stub V9 record is accepted by the gate

**Severity:** High

**Claim.** `evaluateSecurity` checks that the submitted record is clean and
that the verifier's recomputation is clean; it never binds the two. Because the
recomputation is vacuous (H-1/H-2), a hand-written
`{ declaredToolsOnly: true, forbiddenCapabilities: [], exposedSecrets: [] }`
passes even with a real secret in a public payload.

**Evidence chain.**
`src/farmbench/validity/gates.ts#evaluateSecurity`
(`gates.ts:1072-1095`; `pass = clean(security) && verified`) → `ValidityEvidence.v9`
(`gates.ts:225-229,251`) → `validityReleaseReport` (`gates.ts:609-617`) →
`evaluatePublicationGate` (`publish-gate.ts:91-102`).

The tests pin the stub path rather than the production verifier:
`tests/unit/validity/release-verifiers.test.ts:116-120` uses
`verifySecurity: () => ({declaredToolsOnly:true,…})`;
`tests/unit/validity/mandatory-gates-fail-closed.test.ts:114-128,168-177`
explicitly pins a clean stub because "the tool registry boundary is not green
in this tree". `SecurityGateEvidence` has no provenance field that could
distinguish a stub from a measurement.

**Fix.** Add a `source: 'measured' | 'supplied'` discriminator (set only by the
production collectors), require exact field equality between submitted and
recomputed reports, and reject `supplied` unless every field matches. Remove or
correct the stub-only tests.

---

## H-4 · Seed disclosure and prompt parity never block a release

**Severity:** High

**Claim.** `assertSeedDisclosure` and `promptParityGate` are reachable only
through V12, V12 is conditional and absent from `MANDATORY_GATE_IDS`, no
release step produces disclosure evidence, and V12 has no independent verifier.
A leaked season seed or a broken commitment is not a release blocker.

**Evidence chain.**
`src/farmbench/validity/disclosure.ts#assertSeedDisclosure` (`disclosure.ts:78-100`)
← `evaluateDisclosureGate` (`disclosure.ts:177-201`) ←
`src/farmbench/validity/gates.ts#evaluateDisclosure` (`gates.ts:670-710`) ←
`evaluateValidityGates` (`gates.ts:590-601`, emitted only when
`evidence.disclosure` is supplied).

`MANDATORY_GATE_IDS` excludes V12 (`gates.ts:325-336`). `scripts/release.ts#RELEASE_COMMANDS`
produces no `disclosure` section (`release.ts:118-191`), and
`normalizeEvidenceBase` rejects a `disclosure` key on the collect path
(`validity-gates.ts:435-509`). `ValidityVerifiers` has no disclosure hook
(`gates.ts:131-162`).

**Fix.** Add a release step that builds V12 evidence for the real season
(`buildSeedDisclosure` + sealed manifest/artifacts + two adapter transcripts),
add `verifyDisclosure` to `ValidityVerifiers` and supply it from
`createProductionVerifiers`, and make V12 mandatory (or always emitted) on the
publication path.

---

## H-5 · `validity:gates --collect` can never pass, so the release never reaches V9 settlement

**Severity:** High

**Claim.** In the collect path, `verifyNightly` is defined but returns `null`
(harness collection is off), which makes `evaluateValidityGates` emit a
synthetic failing V11. `--base` cannot carry nightly evidence. The command
therefore always exits 1, and `runReleaseWorkflow` stops at that step.

**Evidence chain.**
`scripts/validity-gates.ts#runCollection` (`validity-gates.ts:681-687`) →
`createProductionVerifiers` without `collectHarnessEvidence`
(`production-verifiers.ts:125-136`) → `evaluateValidityGates`
(`gates.ts:485-500,587-589`) → `publishable = report.publishable && …`
(`validity-gates.ts:686-687`) → `scripts/release.ts#runReleaseWorkflow`
(`release.ts:290-313`).

`normalizeEvidenceBase` accepts only v1-v10 sections and a fixed key list, so a
`nightly` key in the base file is a `TypeError` (`validity-gates.ts:435-509`).
Additionally `dist/validity-evidence-input.json` has no producer in the repo
(`release.ts:17` reads it; nothing writes it).

**Fix.** Let `--collect` opt into harness collection (or accept `nightly`/`v11`
from the base file) so V11 is not structurally failing; commit or generate
`dist/validity-evidence-input.json`; and either wire V10/V12 inputs into the
publish step or drop it from `RELEASE_COMMANDS`.

---

## M-1 · `--self-check` never reports success and its V9 pass is vacuous

**Severity:** Medium

**Evidence chain.**
`scripts/validity-gates.ts#runSelfCheck` (`validity-gates.ts:335-431`):
`evidence` carries only V6/V7/V9/V13 (`validity-gates.ts:375-380`);
`release = validityReleaseReport(evidence, production.verifiers)`
(`validity-gates.ts:395`); `pass` requires `release.publishable`
(`validity-gates.ts:425-430`), which is false because V1-V5 and V8 are missing.
The V9 half passes from an empty secret scan (`capabilities.ts:348-351`), and
the `capabilities` summary drops the boundary lists and advisory fields
(`validity-gates.ts:381-390`).

**Fix.** Exit 0 on `harnessPass` (and report the release report separately), or
evaluate only the gates the self-check can produce. Include
`undeclared`/`missing` in the summary.

---

## M-2 · V9 evidence discards the tool names that explain a boundary failure

**Severity:** Medium

**Evidence chain.**
`ToolBoundaryMeasurement` carries `undeclared`/`missing`
(`src/farmbench/validity/capabilities.ts:277-302`), but
`capabilityEnforcementReport` keeps only `declaredToolsOnly`
(`capabilities.ts:352-361`), and `SecurityGateEvidence` has no such fields
(`gates.ts:225-229`). `evaluateSecurity`'s evidence string can only print
`declaredToolsOnly=false` (`gates.ts:1093`).

**Fix.** Add `undeclaredTools`/`missingTools` to both records, include them in
`clean()` and in the evidence string.

---

## M-3 · `declaredToolsOnly` is a dead input, and a unit test pins the opposite

**Severity:** Medium

**Evidence chain.**
`capabilityEnforcementReport` accepts `declaredToolsOnly?: boolean`
(`capabilities.ts:330`) and never reads it (`capabilities.ts:343-367`).
`aggregatePreflightChecks` accepts it too (`capabilities.ts:221-225`) and drops
it when calling the report (`capabilities.ts:250-253`).
`tests/unit/validity/scoring-validity.test.ts:354-376` expects
`capabilityEnforcementReport({ declaredToolsOnly: true, publicPayloads: [...] }).pass`
to be `true`; the implementation returns `false` (no lists → `measured = null`
→ `declaredToolsOnly = false`). `lat.md/validity-evidence.md` says there is no
boolean fallback.

**Fix.** Delete the input (or define it as a lower bound that cannot raise a
measured result) and correct the test.

---

## M-4 · V9 is not observable to the season agent or the dashboard

**Severity:** Medium

**Evidence chain.**
No tool in `src/farmbench/tools/**` exposes validity, V9, the boundary or the
secret scan (`rg -i 'validity|v9|capability'` finds only unrelated domain
words). The dashboard's run security section hardcodes
`gateState: 'not-evaluated'` (`src/_elysia/app/src/routes/runs.ts:188-194`) and
`validity-summary.ts` renders `verdictRow`/`provenanceRecordRow` as
not-evaluated/unavailable (`validity-summary.ts:343-425`); `secretScanRow` is
`not-scanned` because no secret scan result is supplied
(`validity-summary.ts:312-341`).

**Fix.** Persist the V9 subset of the release report beside each run and render
it; add a read-only `get_validity_status` tool if the season agent is meant to
see it.

---

## M-5 · `secretExposureScan` misses escaped/non-plain secrets and throws on unserializable payloads

**Severity:** Medium

**Evidence chain.**
`src/farmbench/validity/capabilities.ts#secretExposureScan`
(`capabilities.ts:136-149`) matches `JSON.stringify(payloads).includes(secret)`.
A secret containing `"`/`\`/control characters is JSON-escaped in the payload
and not matched; `Map`/`Set` values and `toJSON`-hidden fields serialize away;
cyclic payloads and `BigInt` make `JSON.stringify` throw, which
`capabilityEnforcementReport` (`capabilities.ts:348-351`) does not catch.

**Fix.** Scan a canonical, lossless projection and the decoded values; treat a
serialization failure as a failing scan sentinel instead of throwing.

---

## M-6 · `assertSeedDisclosure` passes with zero artifacts; the strict variant is unreachable

**Severity:** Medium

**Evidence chain.**
`assertSeedDisclosure` (`src/farmbench/validity/disclosure.ts:78-100`) returns
`pass: true` for `publicArtifacts: []` (only the commitment is checked).
`assertSeedDisclosureStrict` (`disclosure.ts:108-132`) requires a non-empty seed
and artifact list but is called only from `evaluateDisclosureGate` when an
`adapter` argument is supplied (`disclosure.ts:190-193`); the V12 gate never
supplies it (`gates.ts:681-685`).

**Fix.** Require at least one artifact in `assertSeedDisclosure` (or call the
strict variant from V12).

---

## M-7 · Real secrets can only enter V9 through argv

**Severity:** Medium

**Evidence chain.**
`src/farmbench/validity/publish-gate.ts#verifierInputFromArgs`
(`publish-gate.ts:233-240`) reads `--secret` values from the command line;
`productionInputFromArgs` in the validity script has no other source. Provider
credentials are already loaded from the environment by
`src/farmbench/settings.ts#loadSettings`, but are not reused here.

**Fix.** Read secrets from the environment/settings or a protected file, never
argv.

---

## L-1 · Advisory capability fields have no consumer

**Severity:** Low

**Evidence chain.** `capabilityEnforcementReport` attaches
`architectureGateEvidence` and `errataGateEvidence`
(`src/farmbench/validity/capabilities.ts:369-376`); grep finds no reader
anywhere. `authorityLiveness` reaches only
`PublicationGateResult.authority` (`publish-gate.ts:115-116,133-135`), never a
gate verdict. The docs call them advisory, which is accurate - but then they
are unread evidence on a security record.

**Fix.** Wire them into a gate or delete them.

---

## L-2 · Published helpers with no live caller

**Severity:** Low

**Evidence chain (callers traced).**
- `assertCapabilitiesDenied` (`capabilities.ts:107-116`) - no caller; listed in
  `scripts/unused-exports-baseline.json:224`.
- `authorityLivenessSummary` (`capabilities.ts:184-202`) - no caller.
- `aggregatePreflightChecks` (`capabilities.ts:221-274`) - tests only
  (`tests/unit/validity/scoring-validity.test.ts:519-550`).
- `secretExposureScan` (`capabilities.ts:136-149`) - only the same module;
  listed in `scripts/unused-exports-baseline.json:226`.
- `buildSeedDisclosure` (`disclosure.ts:135-150`) - tests only
  (`scoring-validity.test.ts:307`).
- `assertSeedDisclosureStrict` (`disclosure.ts:108-132`) - dead branch (M-6).
- `writeLeaderboardStrict` (`src/farmbench/runner/results.ts:1557-1568`,
  re-exported at `disclosure.ts:26`) - no caller anywhere.

The release's `check-helper-callers.ts` only inspects files whose name contains
"helper" (`scripts/check-helper-callers.ts:22-25`), so `capabilities.ts` and
`disclosure.ts` are outside that ratchet.

**Fix.** Wire them or baseline them explicitly; extend the helper gate to
`validity/`.

---

## L-3 · Capability probes are heuristic and scan the wrong set

**Severity:** Low

**Evidence chain.**
`probeNoSystemTools`, `probeNoSecretSchemas`, `probeNoOracleTools`
(`capabilities.ts:42-98`) are regex/token scans over `listTools()`
(`registry.ts:1019-1021` = `TOOL_REGISTRY`), not over `providerVisibleTools()`,
so provider-visible aliases (`registry.ts:947-951`) are never scanned. A tool
that exposes a forbidden capability without matching words would pass. These
probes are the only non-tautological input to V9's recomputation.

**Fix.** Scan `providerVisibleTools()`; turn probe hits into named, reviewable
reasons; keep the probes as defense in depth rather than the sole gate.

---

## L-4 · `containsSeasonSeed` treats unserializable payloads as clean

**Severity:** Low

**Evidence chain.**
`src/farmbench/engine/season-seed.ts#containsSeasonSeed`
(`season-seed.ts:58-81`) returns `false` when `JSON.stringify` throws
(lines 66-70). `assertSeedDisclosure` happens to protect the gate path because
`assertPublicArtifactDisclosesNoSeed`
(`src/farmbench/runner/results.ts:818-855`) throws first on unserializable
artifacts, but direct callers of `containsSeasonSeed` would read a cyclic
payload as seed-free.

**Fix.** Throw (or return `true`) for uninspectable payloads.

---

## L-5 · V1's per-model seed-set hash is self-declared

**Severity:** Low

**Evidence chain.**
`createProductionVerifiers` sets `recomputeCommittedSeedSetHash` to the
season-seed commitment (`production-verifiers.ts:103-104,139`).
`evaluateFairness` requires every `model.seedSetHash` to equal that commitment
(`gates.ts:727-730,745-747`) while `fairnessRecomputationFromAttempts` computes
a different per-model seed-set hash (`evidence.ts:200-210`) that is never
compared to the declared one (`gates.ts:788-810`). The two hash families
(`farmbench-fairness-seed-set-v1` vs `commitSeasonSeed`) are unrelated, so the
declared model hash is not bound to the recomputation.

**Fix.** Compare `recomputed.seedSetHash` to each model's `seedSetHash`, and use
one commitment scheme for both.

---

## Summary table

| Id | Severity | One-line |
| --- | --- | --- |
| H-1 | High | V9 secret scan empty on every release path |
| H-2 | High | Live tool-boundary measurement is tautological |
| H-3 | High | Stub V9 record accepted |
| H-4 | High | Seed disclosure/V12 never blocks a release |
| H-5 | High | `--collect` can never pass; release blocked before settlement |
| M-1 | Medium | `--self-check` never passes; V9 pass vacuous |
| M-2 | Medium | V9 evidence drops undeclared/missing tool names |
| M-3 | Medium | `declaredToolsOnly` dead input; contradictory test |
| M-4 | Medium | V9 unobservable to season agent and dashboard |
| M-5 | Medium | Secret scan escape/throw edges |
| M-6 | Medium | Seed disclosure passes with zero artifacts |
| M-7 | Medium | Secrets only via argv |
| L-1 | Low | Advisory capability fields unconsumed |
| L-2 | Low | Orphan validity/disclosure helpers |
| L-3 | Low | Heuristic probes over the wrong tool set |
| L-4 | Low | `containsSeasonSeed` fails open on cycles |
| L-5 | Low | V1 seed-set hash self-declared |
