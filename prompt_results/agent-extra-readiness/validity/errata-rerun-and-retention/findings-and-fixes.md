# Findings and fixes — errata rerun and retention

Severity is ranked by whether the policy can change a published decision. Every finding cites either a live-caller chain (including the caller) or an executed `--seed 1` probe result (see [`probes/`](probes/)). Stage docs: [01](01-orientation.md) · [02](02-drift-detection.md) · [03](03-rule-change-rerun.md) · [04](04-retention-probe.md) · [05](05-harness-replacement.md) · [06](06-report-wiring.md) · [07](07-publication-wiring.md) · [08](08-evidence-and-settlement.md).

---

## F1 — CRITICAL: `requiresRerunForRuleChange` has zero callers; a rule change cannot block republishing

**Evidence (live-caller chain).** `requiresRerunForRuleChange` is defined at `src/farmbench/validity/errata.ts:103`. No module in `src/` or `scripts/` imports `validity/errata.ts`; even `tests/unit/validity/scoring-validity.test.ts:55-59` imports only `createErrataRecord`, `ERRATA_VERSION_POLICY` and `recoverPlantedReportingBug`. The only other mentions are `lat.md/validity-evidence.md:29` and its `.cache` copy. The call chain terminates at the definition.

**Evidence (`--seed 1` probe).** `probe-semantics.ts`: `rerunEmpty.value=false`, `rerunRulesChanged.value=true`, `versionPolicy.value.requiresRerunForRuleChange=true`. `bun run validity:gates -- probes/evidence-rules-v1.json` → exit 0/`publishable:true`; the same command on `evidence-rules-v2.json` (changed `rulesHash`, `scoringHash`, plus an `errata` with `requiresRerun:true`) → **exit 0/`publishable:true** with identical gate results. The underlying `--seed 1` season (`out-season-seed1.json`) and no-op year (`out-noop-seed1.json`, 1460 ticks) are real and were produced by the public CLI.

**Why.** `ValidityEvidence` (`validity/gates.ts:148-161`) has no errata/rerun/provenance field; `evaluateFairness` (`:249`) only compares models to each other.

**Fix.**
1. `src/farmbench/validity/gates.ts#ValidityEvidence`: add `errata?: { readonly entries: readonly ErrataRecord[] }` and `rerun?: { readonly changedRules: readonly string[]; readonly freshEvidence: boolean }`.
2. `src/farmbench/validity/gates.ts#evaluateValidityGates`: import and call `requiresRerunForRuleChange(evidence.rerun.changedRules)`; fail closed when it is true and `freshEvidence !== true`. Add the result as V10 (or fold into `evaluateGolden`).
3. `scripts/validity-gates.ts#runCollection`: accept `--rules-hash`/`--scoring-hash`, compare against the evidence provenance, call `requiresRerunForRuleChange` on changed keys, return 1 and emit `blocked_policies` when fresh evidence is missing.
4. `src/farmbench/public/ops-validity.ts`: re-export `requiresRerunForRuleChange` and `ERRATA_VERSION_POLICY` so the agent can call them.

---

## F2 — CRITICAL: `assertReplacementOnlyForHarnessError` is test-only; V2 accepts an unverified replacement

**Evidence (live-caller chain).** Defined at `src/farmbench/validity/retention.ts:66`. Production callers: **none**. The only caller is `tests/unit/validity/scoring-validity.test.ts:437` (import at `:77`). Not exported from `src/farmbench/public/ops-validity.ts`.

**Evidence (`--seed 1` probe).** `probe-semantics.ts`: the helper correctly throws `"only a harness_error attempt can be replaced"` for a `provider_failure` record built from the real attempt id `seed1:scripted-1:1:1`, and passes for `harness_error`. But `badReplacementOutcome` shows `evaluateValidityGates` **passes V2** for `{ status:'provider_failure', excluded:true, replacementSeedSame:true }`: `pass:true`, `evidence:'…only same-seed harness errors are excluded'`. `reportPassing` likewise passes a harness_error outcome with only an attested `replacementSeedSame:true`.

**Why.** `src/farmbench/validity/gates.ts#evaluateOutcomes` (`:293-333`) calls only `requiresSameSeedReplacement`, which is `failureClass === 'harness_error'`, and otherwise trusts a self-reported boolean. It never checks failure class, seed or retained evidence.

**Fix.**
1. `src/farmbench/validity/gates.ts#OutcomeHandlingEvidence`: add `failureClass`, `failedSeed`, `replacementSeed`, `failedArchivePath`/`failedTranscriptPath`, `replacementOfRunId`.
2. `src/farmbench/validity/gates.ts#evaluateOutcomes`: for any record with `replacementSeedSame` or `replacementOfRunId`, call `assertReplacementOnlyForHarnessError` with fields derived from the record, and fail V2 on any throw. Delete reliance on the bare `replacementSeedSame` boolean.
3. `scripts/validity-gates.ts#runCollection`: import and invoke the helper for every replacement record supplied via `--base`; block publication on rejection.
4. `src/farmbench/public/ops-validity.ts`: export `assertReplacementOnlyForHarnessError`, `indexRetainedEvidence`, `discoverRetainedEvidence`.

---

## F3 — CRITICAL: `detectAdapterDrift` is test-only and cannot force a separate leaderboard entry

**Evidence (live-caller chain).** Defined at `src/farmbench/validity/bundles.ts:85`. Production callers: **none**. Only `tests/unit/validity/scoring-validity.test.ts:39-40,412` imports/calls it. Not exported from `src/farmbench/public/ops-validity.ts`.

**Evidence (`--seed 1` probe).** `probe-semantics.ts`: rulesHash change → `rulesChanged:true, requiresNewEntry:true`; scoringHash change → `scoringChanged:true, requiresNewEntry:true`. Yet `probe-report.ts` using the real `--seed 1` manifest ranked the original and a `rules-v2` drifted twin together as **one** `scripted-1` entry with `runCount:2`. The manifest's key list has `carriesProvenanceHash:false`.

**Why.** `AttemptManifest` (`season/orchestration.ts:39-110`) has no `rulesHash`/`scoringHash`/`catalogHash`; the drift function cannot be called from a report even if someone wanted to.

**Fix.**
1. `src/farmbench/season/orchestration.ts#AttemptManifest`: add `provenance?: ResultProvenance` (or explicit `rulesHash`, `scoringHash`, `catalogHash`, `engineBuildHash`) and populate it in the orchestration result builder.
2. `src/farmbench/season/reports.ts#buildSeasonLeaderboard`: before ranking, group attempts by `detectAdapterDrift` result; when `requiresNewEntry` is true against the committed baseline, create a distinct entry (or refuse to merge) instead of aggregating into one median.
3. `src/farmbench/public/ops-validity.ts` and `src/farmbench/public/ops-season.ts`: export `detectAdapterDrift` and a `get_evidence_drift` read-only tool backed by it.

---

## F4 — HIGH: `replaceHarnessFailedAttempt` is correct but unreachable from the agent surface

**Evidence (live-caller chain).** Defined at `src/farmbench/season/manager.ts:236`; re-exported at `src/farmbench/public/ops-season.ts:47` → `src/farmbench/ops-surface.ts:6` → `api-manifest.json`. No production module imports `season/manager.ts`; real callers are only `tests/unit/season/manager.test.ts:102,104,138`. `farmbench --help` has no replacement command.

**Evidence (`--seed 1` probe).** `probe-dispatcher.ts`: 403 registered tools, and filtering for `errata|drift|rerun|replace|publish|release|provenance` yields only `release_lien` and `release_beneficials` (false positives). `probe-semantics.ts`: direct calls reject provider_failure and preserve the original seed/archive on a harness replacement (`originalRetained:true`).

**Fix.** Add a guarded dispatcher tool `replace_harness_attempt` in `src/farmbench/tools/registry/scheduler.ts` (or a new `registry/validity.ts`) that validates the caller is an operator and delegates to `replaceHarnessFailedAttempt`; add `farmbench season replace-harness <failed-run-id> <replacement-run-id>` in `src/farmbench/season/cli.ts`. Call `assertSeasonCloseable` from the same CLI closure path.

---

## F5 — HIGH: reports cannot consult drift/rerun/replacement because manifests carry none of it

**Evidence (live-caller chain).** `src/farmbench/season/reports.ts#buildSeasonLeaderboard:109` is called by `buildSeasonReport:169,171`, `src/farmbench/cli/commands/leaderboard.ts:36` and tests. Its only filter is `isRankable` (`runner/rankability.ts:30`). `writeSeasonReport:292` only checks seed disclosure.

**Evidence (`--seed 1` probe).** `probe-report.ts`: `carriesProvenanceHash:false`, `carriesReplacementLink:false`; drifted and bad-replacement attempts both appear in the ranked/audit output; `reportBadReplacement` keys have `hasDriftField:false`, `hasRerunField:false`, `hasReplacementField:false`.

**Fix.** Alongside F3/F4, add `replacementOfRunId`/`replacedByRunId` and provenance to `AttemptManifest`, then make `buildSeasonReport` include a `policyChecks` section with the results of `detectAdapterDrift`, `requiresRerunForRuleChange` and `assertReplacementOnlyForHarnessError`, and make `writeSeasonReport` refuse to persist a report whose `policyChecks` contain a rejection.

---

## F6 — HIGH: the release workflow never runs a validity gate

**Evidence (live-caller chain).** `scripts/release.ts#runReleaseWorkflow:44` iterates `RELEASE_COMMANDS:28` → `RELEASE_COMMANDS`; the list is `release-metadata, security, types, lint, architecture, catalog, golden, cli-help, smoke`. No release step calls `scripts/validity-gates.ts`, `buildSeasonLeaderboard` or any policy helper.

**Evidence (`--seed 1` probe).** `probe-release.ts`: `releaseHasValidityGate:false`, `releaseCommandMentionsPolicy:false`, `releaseStepCount:9`.

**Fix.** Insert `{ name:'validity-gates', command:['bun','run','validity:gates','--','--collect','--rules-hash',<current>,'--scoring-hash',<current>] }` before `smoke` in `RELEASE_COMMANDS`; keep `runReleaseWorkflow`'s fail-fast behavior so a nonzero gate sets `ok:false` and no `dist/release.json` is published.

---

## F7 — HIGH: `validity-gates --collect` has no errata/drift/rerun/replacement evidence section

**Evidence (live-caller chain).** `scripts/validity-gates.ts#runCollection:218` imports only baselines, capabilities, engine-exploits, evidence, exploits, gates, metamorphic, nightly and performance modules. `ValidityEvidence` (`validity/gates.ts:148-161`) has only `v1`…`v9`.

**Evidence (`--seed 1` probe).** `bun run validity:gates -- --collect` → exit 1, `missing:['V1','V2','V3','V4','V5','V8']`, `policy fields: []`. Direct publish with changed hashes (`evidence-rules-v2.json`) still exits 0.

**Fix.** Extend `ValidityEvidence` per F1/F2 and have `runCollection` populate the new sections from `--base`, `--rules-hash`, `--scoring-hash` and a supplied retained-evidence index (`indexRetainedEvidence`/`discoverRetainedEvidence`). Include the new section names in `missingEvidenceSections` (`validity/evidence.ts`) so they fail closed when absent.

---

## F8 — MEDIUM: `assertSeasonCloseable` is not called in production and ignores non-harness replacement markers

**Evidence (live-caller chain).** Defined at `src/farmbench/season/manager.ts:330`; referenced only in `scripts/unused-exports-baseline.json:218`, `api-manifest.json` and `tests/unit/season/manager.test.ts`. No production caller.

**Evidence (`--seed 1` probe).** `probe-semantics.ts` `closeWithBadReplacement`: a `provider_failure` attempt with `replacedByRunId` closed successfully (`{ failed:2, replaced:0, archived:2 }`), because the guard only checks `failureClass === 'harness_error'`.

**Fix.** Call `assertSeasonCloseable` from `src/farmbench/season/cli.ts` and `src/farmbench/season/orchestration.ts` at attempt closure; extend the guard at `manager.ts:350-378` to reject any non-`harness_error` attempt carrying `replacedByRunId`, and require the replacement to be a started/finished `harness_error` record with a retained archive.

---

## F9 — MEDIUM: V2 trusts a self-attested `replacementSeedSame` flag

**Evidence (live-caller chain).** `src/farmbench/validity/gates.ts#evaluateOutcomes:317-322` → `runner/rankability.ts#requiresSameSeedReplacement:35` (returns `failureClass === 'harness_error'`). No retention helper in the chain.

**Evidence (`--seed 1` probe).** `probe-semantics.ts` `badReplacementOutcome`: V2 `pass:true` for a `provider_failure` outcome with `replacementSeedSame:true`; `reportPassing` contains a `harness_error` outcome that passes with no archive or seed evidence at all.

**Fix.** Replace the boolean with verified evidence fields and call `assertReplacementOnlyForHarnessError` as in F2; fail closed when the flag is present but the evidence needed to verify it is missing.

---

## F10 — LOW: policy helpers are absent from the curated public validity surface

**Evidence (live-caller chain).** `src/farmbench/public/ops-validity.ts` re-exports only `validity/{evidence,exploits,gates}.ts`; `public/validity.ts` re-exports that barrel; `src/farmbench/index.ts:14` re-exports `public/validity.ts`. `errata.ts`, `retention.ts` and `bundles.ts` appear nowhere in those files (the only `retention` hits in `public/` are agronomic `retentionOfferCents` in `engine.ts`/`engine-operations.ts`). The helpers are reachable only by deep internal imports, which is how the tests reach them.

**Evidence (`--seed 1` probe).** `probe-dispatcher.ts`: no policy tool among the 403 registered tools; orientation doc confirms no CLI/observation surfacing.

**Fix.** Re-export the three modules from `src/farmbench/public/ops-validity.ts` (types and functions), regenerate `src/farmbench/api-manifest.json` with `bun run api:manifest`, and add the read-only tools described in F3/F4.

---

## Fix order

1. F1 + F2 + F3 (make the three helpers live in gates/collection — unblocks every downstream decision).
2. F6 + F7 (release and collection actually consult them).
3. F5 + F4 (manifests carry provenance/replacement; agent can request a replacement).
4. F8 + F9 (closure and V2 stop trusting attestations).
5. F10 (public barrel and tools so the agent can see and invoke the policy).
