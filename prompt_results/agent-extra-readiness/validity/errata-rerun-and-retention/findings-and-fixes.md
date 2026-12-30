# Findings and fixes

Audited 2026-12-30 for
`prompts/extra-prompts/validity/16-errata-rerun-and-retention-farmer.md`.
Severity-ranked.

## F1 — BLOCKER: live NAV breakdown fails the result-record schema

**Symptom.** A fixed-seed 365-day season (`--seed 1`) runs and archives, but
`buildSeasonReport` throws and no report/leaderboard is written:

```
$ bun src/farmbench/cli.ts season --provider scripted --seed 1 --runs 1 \
    --days 365 --season probe-365 --data-dir /tmp/fbprobe365 --allow-small-sample
Season report build failed; manifest: /tmp/fbprobe365/seasons/~probe-365/manifest.json:
Invalid run result record: /score/opening must NOT have additional properties ...
```

**Root cause.** `NavBreakdownSchema` in
`src/farmbench/runner/results.ts:94` has `additionalProperties: false` and omits
`fieldTileNavCents` and `npcCapacityAdjustmentCents`, which the live scorer
emits (`src/farmbench/engine/scoring.ts:883,965,1103,1104`). Verified by
diffing the probe manifest keys against the schema field list:

```
extra in live: ['fieldTileNavCents', 'npcCapacityAdjustmentCents']
```

**Caller chain.** CLI `season` → `runSeasonCli` →
`orchestrateSeason` (writes manifest) → `buildSeasonReport`
(`src/farmbench/season/reports.ts:319`) → `buildSeasonLeaderboard` →
`manifestsToResultRecords` → `createRunResultRecord` → `validateRunResultRecord`
→ `validateRunResultSchema`.

**Fix.** Add the two fields as `Type.Optional(MoneySchema)` to
`NavBreakdownSchema` in `src/farmbench/runner/results.ts`,
matching the authoritative `NavBreakdown` type in
`src/farmbench/engine/scoring.ts`. Add a regression test that scores a real run
(`scoreFarmRun`) and round-trips the breakdown through
`validateRunResultRecord`.

## F2 — HIGH: rule-change rerun is not wired into the season report path

**Evidence.** `src/farmbench/season/cli.ts#runSeasonCli` accepts no
`--changed-rules` or `--rerun-evidence` options and never calls
`evaluateRuleChangeRerun`. `src/farmbench/season/reports.ts#writeSeasonReport`
(line 628) checks replacement evidence but not rerun/drift/errata. A rule change
can therefore be recorded into a fresh season report without any freshness
check.

**Live callers that do enforce it:** `publish-gate.ts#evaluatePublicationGate`
(line 189) and `scripts/release.ts#runReleaseWorkflow` (line 277) only.

**Fix.** Thread a `RuleChangeRerunEvidence` (from `--changed-rules` and
`--rerun-evidence`) into `runSeasonCli`, compute `evaluateRuleChangeRerun`
before `buildSeasonReport`/`writeSeasonReport`, and fail the write when
`rerun.required && !rerun.pass`. Record the decision on `SeasonReport.errata`.

## F3 — MEDIUM: publication rerun flags are undocumented and undiscoverable

**Evidence.** `src/farmbench/cli.ts:49` help text and
`lat.md/cli-commands.md` do not list `--changed-rules` or `--rerun-evidence`,
although `src/farmbench/validity/publish-gate.ts#positionalPath` recognises both
and the gate behaves correctly when supplied (probe
`publish_gate_rerun` returned `rerun.pass:false`). An agent cannot discover the
only way to satisfy the rerun gate through `farmbench publish`.

**Fix.** Add both flags to the `publish`/`validity` usage in `cli.ts` and to
`lat.md/cli-commands.md`.

## F4 — MEDIUM: errata register is advisory only

**Evidence.** `ERRATA_REGISTER` and `errataGateEvidence` are consumed only by
`src/farmbench/validity/capabilities.ts#capabilityEnforcementReport` (line 351),
which attaches them to the V9 report as advisory metadata. `lat.md/validity.md`
states authority/errata evidence "never enters the `allowed` decision". The
`requiresRerun` field on `ERRATA_REGISTER` therefore cannot block anything.

**Fix.** Either (a) make `evaluatePublicationGate` consult
`errataGateEvidence(version, changedRules, ERRATA_REGISTER)` so a registered
`requiresRerun` record forces a rerun decision, or (b) keep it advisory and
remove the implication that the errata register bounds publication.

## F5 — LOW: validity orientation tool omits errata/rerun/retention policy

**Evidence.** `get_validity_status`
(`src/farmbench/tools/registry/observe.ts:386`) returns gate ids, schema
rollout, authority and catalog provenance, but not the no-overwrite/rerun/
replacement policy. The prompt asks whether the agent sees the no-overwrite and
rerun policies; through the tool surface it does not.

**Fix.** Add `errataPolicy`, `retentionPolicy` and a
`requiresRerunForRuleChange` note to `get_validity_status` data, or link the
policy into its description.

## F6 — LOW: stale unused-export baseline entry

**Evidence.** `scripts/unused-exports-baseline.json:232` lists
`src/farmbench/validity/errata.ts:requiresRerunForRuleChange`, yet the symbol has
live callers (`errata.ts:80`, `errata.ts:209`). The baseline entry can mask a
future orphan.

**Fix.** Remove the entry from the baseline.

## Confirmed working (no finding)

- `detectAdapterDrift`: changed `rulesHash`/`scoringHash` ⇒
  `requiresNewEntry: true`; `assertSameAdapterEntry` throws.
- `requiresRerunForRuleChange` / `evaluateRuleChangeRerun`: stale manifest ⇒
  `pass: false`, fresh ⇒ `pass: true`, empty ⇒ `pass: false`.
- `assertReplacementOnlyForHarnessError`: `provider_failure` throws; wrong seed
  throws; wrong `replacementOfRunId` throws.
- `replaceHarnessFailedAttempt`: `provider_failure` throws; `harness_error`
  accepted with seed preserved and original retained.
