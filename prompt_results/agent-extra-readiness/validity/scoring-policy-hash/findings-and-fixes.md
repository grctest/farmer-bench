# Findings and fixes - scoring policy hash and seed disclosure

Severity-ranked. Every finding cites a `file#symbol` pair with its live-caller
chain (no tests or simulations were run in this audit; see
[README.md](README.md#method-and-constraints)).

Counts: **High 3, Medium 9, Low 6**.

| Id | Severity | Title |
|---|---|---|
| SP-01 | High | Sealed-result verification is not anchored to the live scoring policy |
| SP-02 | High | Season leaderboard discards provenance and scoring identity |
| SP-03 | High | Release collection drops the committed scoring hash so V1 cannot bind |
| SP-04 | Medium | Outcome-to-basis policy has no consumer; rule duplicated as literals |
| SP-05 | Medium | Policy hash covers a subset of score-affecting inputs |
| SP-06 | Medium | Human game session seals a fabricated scoring identity |
| SP-07 | Medium | Sealed fingerprint leaves several record fields unbound |
| SP-08 | Medium | v1 score cards are provenance-sealed only and still enter leaderboards |
| SP-09 | Medium | No surface publishes the policy identity to the agent or operator |
| SP-10 | Medium | Default leaderboard seed check degrades to an empty seed set |
| SP-11 | Medium | `get_season_manifest` hands effective seeds to the agent |
| SP-12 | Medium | Persisted run scores carry no policy identity |
| SP-13 | Low | Doc-named `portableProvenanceView` has no caller |
| SP-14 | Low | Growing-crop haircut authority is inverted |
| SP-15 | Low | `assertSeedDisclosure` has an unreachable false branch |
| SP-16 | Low | Short numeric seeds cause substring false positives |
| SP-17 | Low | V12 seed disclosure is conditional and absent from the default profile |
| SP-18 | Low | No tamper-probe harness or field-level seal diagnostics |

---

## SP-01 (High) - Sealed-result verification is not anchored to the live scoring policy

**Where:** `src/farmbench/runner/results.ts#verifySealedRunResultRecord`
(741-779), `#sealedResultFingerprint` (620-643), `#buildLeaderboard`
(1160-1311), `#resultProvenanceIdentityKey` (1149-1158);
`src/farmbench/validity/gates.ts#evaluateFairness` (713-835);
`src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`
(120, 147).

**Evidence chain:** `src/farmbench/season/attempt.ts#buildAttemptProvenance`
(368-425, `scoringHash: SCORING_POLICY_HASH` at 382) ->
`src/farmbench/persistence/run-manager.ts#persistManagedRunResult` (295-331)
-> `results.ts#createSealedRunResultRecord` (912-959) ->
`results.ts#writeRunResultRecord` (962-980). On read,
`#validateRunResultRecord` (467-531) -> `#asRunResultRecordView` (459-464) ->
`#verifySealedRunResultRecord`, which only checks that the fingerprint is
self-consistent and that provider/model match the provenance. No code compares
`provenance.scoringHash` with `SCORING_POLICY_HASH`. `#buildLeaderboard` only
requires all records on a board to share one identity. V1's `scoringBound`
(`gates.ts` 777-781) compares `evidence.committedScoringHash` - an
operator-supplied string - with the live hash, never with a sealed record or a
manifest.

**Impact:** a card sealed under a stale or forged scoring identity passes
verification, and a season of such cards can publish if the evidence file
claims the live hash. This is the central gap in "scoring identity is bound
into sealed result provenance".

**Fix:** in `verifySealedRunResultRecord`, after schema validation:
`if (sealed.provenance.scoringHash !== SCORING_POLICY_HASH) throw new TypeError(...)`
naming both values (import from `../engine/scoring.ts`). Extend
`resultProvenanceIdentityKey` with the live check. Extend
`FairnessAttemptInput` (`gates.ts` 70-76) with `scoringHash` and
`rulesHash`, populate them in `src/farmbench/validity/publish-gate.ts#fairnessAttemptFromEntry`
(302-338) from `runConfigIdentity`, and require every attempt to match both
`committedScoringHash` and the live hash.

---

## SP-02 (High) - Season leaderboard discards provenance and scoring identity

**Where:** `src/farmbench/season/reports.ts#manifestsToResultRecords`
(207-232), `#buildSeasonLeaderboard` (242-269), `#assertNoAdapterDrift`
(296-311); `src/farmbench/season/cli.ts` 315-320.

**Evidence chain:** `manifestsToResultRecords` calls
`results.ts#createRunResultRecord` (420-451) with identity and score but no
provenance, so `provenance`/`provenanceFingerprint` are absent.
`buildSeasonLeaderboard` passes those records to `#buildLeaderboard`, whose
identity key is `{rulesHash: null, catalogHash: null, scoringHash: null,
engineBuildHash: null, seasonCommitment: null}` for every row.
`src/farmbench/season/cli.ts` (319) writes that board with
`results.ts#writeLeaderboard`. The manifests do carry
`runConfigIdentity.scoringHash` (`attempt.ts#attemptRunConfigIdentity`
84-112; `orchestration.ts#AttemptManifest` 46-54, 147) and
`manifests.ts#SCORED_ATTEMPT_FIELDS` (30-73) binds it, but the projection
drops it.

**Impact:** the published leaderboard and report cannot be attributed to a
scoring policy. The same board artifact is what operators pass to V10
(`publish-gate.ts#readRankedAttemptCount`, 194-209), so the ranked-sample count
is audited without any policy identity. A policy change between attempts would
be invisible.

**Fix:** give `manifestsToResultRecords` the sealed provenance (either extend
`AttemptManifest` with the `ResultProvenance` produced in `executeAttemptInner`
or rebuild it from `runConfigIdentity` plus `SCORING_POLICY_HASH`), pass it to
`createRunResultRecord`, add `rulesHash`/`catalogHash`/`scoringHash` to
`adapterIdentity` in `assertNoAdapterDrift`, and add a board-level assertion
that every `medianRun.provenance.scoringHash` equals the live policy.

---

## SP-03 (High) - Release collection drops the committed scoring hash so V1 cannot bind

**Where:** `scripts/validity-gates.ts#normalizeEvidenceBase` (435-509).

**Evidence chain:** `inputKeys` (445-459) omits `committedRulesHash` and
`committedScoringHash`, so a flat evidence file carrying either throws
`unsupported key in --base evidence`. The nested branch (483-495) copies only
`committedSeedSetHash` and `models` from `sections.v1`.
`collectAutomatedValidityEvidence` does not add them. `scripts/release.ts#RELEASE_COMMANDS`
(141-157) runs `validity:gates --collect --base dist/validity-evidence-input.json`,
and `scripts/validity-gates.ts#runSelfCheck` (~409-430) requires
`release.publishable`. In `gates.ts#evaluateFairness`, `scoringBound` is false
without `committedScoringHash` (777-781), so V1 fails.

**Impact:** the shipped release collection path cannot satisfy V1's scoring
binding. The fail-closed direction is safe, but the binding is unreachable and
the documented V1 check cannot be exercised.

**Fix:** add both keys to `inputKeys` and copy them from the nested v1 section:

```ts
...(v1.committedRulesHash === undefined ? {} : { committedRulesHash: v1.committedRulesHash }),
...(v1.committedScoringHash === undefined ? {} : { committedScoringHash: v1.committedScoringHash }),
```

Add a release assertion that the collected V1 evidence's
`committedScoringHash` equals the live `SCORING_POLICY_HASH`.

---

## SP-04 (Medium) - Outcome-to-basis policy has no consumer; rule duplicated as literals

**Where:** `src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH` (1122-1132,
`outcomeBasis`), `#scoreFarmRun` (1291-1367, basis selection 1321-1322 and
1344-1347).

**Evidence chain:** a repo-wide search for `outcomeBasis` finds only the hash
literal at scoring.ts:1126. The same rule is encoded as literals in
`src/farmbench/season/attempt.ts` 635, `src/farmbench/runner/results.ts` 1261 and
1394, `src/farmbench/engine/state/nav.ts` 63,
`src/farmbench/engine/facade.ts#navSnapshot` (~401, `forced` when bankrupt),
and `src/farmbench/persistence/run-store.ts` 467. All are live: the attempt
manifest, leaderboard basis, NAV tool views and persisted score status depend
on them.

**Impact:** the policy record claims a basis rule that nothing enforces. If
one literal changes (or a new site is added) the hash still says
`{completed: 'holding', other: 'forced'}` and the version is not bumped
automatically. The identity cannot track the rule.

**Fix:** export a frozen `SCORING_POLICY` (or `SCORING_POLICY_INPUTS`) from
`scoring.ts`, add `basisForOutcome(outcome: FarmOutcome): NavBasis` reading
`SCORING_POLICY.outcomeBasis`, use it in `scoreFarmRun` and all six sites, and
compute `SCORING_POLICY_HASH` from the same object.

---

## SP-05 (Medium) - Policy hash covers a subset of score-affecting inputs

**Where:** `src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH` (1122-1132)
versus `#RESIDUE_NAV_PASS_CREDIT_CENTS` (557),
`#RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS` (559), `#RESIDUE_NAV_BUCKET_CAP_CENTS`
(561), `#LIQUIDATION_WINDOW_DAYS` (1588),
`#DEFERRED_SALE_SETTLEMENT_RISK_PCT` (1591), `#SOIL_N_REFERENCE_KG_HA` /
`#SOIL_P_REFERENCE_KG_HA` / `#SOIL_K_REFERENCE_KG_HA` (408-410),
`#NEUTRAL_STANDING_POINTS` (412), `#WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE` (346);
`src/farmbench/engine/competitor-arena.ts#NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY`
(read at scoring.ts:1264); `src/farmbench/engine/crop-valuation.ts#PROVISIONAL_HARVEST_COST_RATE`
(10, read by `src/farmbench/engine/crop-zones.ts` 471 and
`src/farmbench/engine/crop-completion.ts` 1170 to derive net crop price).

**Evidence chain:** `environmentalQualityBreakdown` (scoring.ts ~600-680)
reads the residue and reference constants into a signed NAV bucket;
`terminalSettlementPayout` (1702-1759) reads the liquidation window and
settlement risk and is called by `attempt.ts#terminalSettlementPosting`
(197-229); `npcCapacityNavAdjustmentCents` (1250-1266) adjusts NAV;
`growingCropValueCents` prices the `growingCrops` bucket. Only three quality
constants plus the two haircut tables are in the hash.

**Impact:** tuning any omitted constant changes a run's NAV but not
`SCORING_POLICY_HASH`, so two runs under different policies share one identity.
This contradicts `lat.md/architecture.md` line 41 ("pins every score-affecting
policy input") and `lat.md/provenance-integrity.md` line 15 ("any policy edit
invalidates provenance").

**Fix:** gather every score-affecting constant into one exported
`SCORING_POLICY_INPUTS` object and hash it wholesale; add a guard test that
walks the constants read by `collectRawSums`, `environmentalQualityBreakdown`
and `terminalSettlementPayout` and asserts each is in the policy object.

---

## SP-06 (Medium) - Human game session seals a fabricated scoring identity

**Where:** `src/_elysia/app/src/sessions/manager.ts#buildProvenance`
(1240-1270, specifically 1247-1250:
`scoringHash: canonicalHash({ scoring: 'farmbench-realism-v1', engine: ENGINE_VERSION })`).

**Evidence chain:** `#finalize` (1144-1209) calls `buildProvenance` (1169) and
passes it to `src/farmbench/persistence/run-manager.ts#finishManagedRun`
(1180) or `#failManagedRun` (1194), which seal through
`results.ts#createSealedRunResultRecord`. The dashboard cannot import the real
constant: `SCORING_POLICY_HASH` is absent from
`src/farmbench/public/engine.ts` and from
`src/farmbench/api-manifest.json`.

**Impact:** a sealed human card binds a scoring identity unrelated to the
policy that scored it. `validity/bundles.ts#detectAdapterDrift` (86-116) would
report `scoringChanged` against any official row, and any audit that trusts
`scoringHash` is misled.

**Fix:** export `SCORING_POLICY_HASH` and `SCORING_POLICY_VERSION` from
`public/engine.ts` (and pin them in `api-manifest.json`), then use the live
hash in `buildProvenance`. If human rows need a separate identity, name it
`humanBaselineScoringHash` rather than overloading `scoringHash`.

---

## SP-07 (Medium) - Sealed fingerprint leaves several record fields unbound

**Where:** `src/farmbench/runner/results.ts#sealedResultFingerprint`
(620-643), `#SealedRunResultRecordSchema` (291-315),
`#verifySealedRunResultRecord` (741-779).

**Evidence chain:** the fingerprint input covers provenance, `runId`,
`seasonId`, `score`, optional `usage`, `failureClass` and
`excludedFromRanking`. It does not cover `runNumber`, `baseSeed`, `conduct`,
`stewardship`, `schemaVersion`, `sealVersion`, top-level `provider` or
`modelKey`. Provider/model key are cross-checked against provenance
(770-777); the others are not. `runNumber` and `baseSeed` are replicate and
seed-commitment identity copied from the manifest into published records
(`src/farmbench/season/manager.ts` 140-148, 519-529; `season/pilot.ts` 103,
199; `results.ts#publicationSecretSeeds` 1464-1477 reads the manifest's
`baseSeed`). `conduct` and `stewardship` are published evidence fields.

**Impact:** tampering with replicate identity or evidence fields on a sealed card
is not detected (see [05-tamper-probe.md](05-tamper-probe.md)).

**Fix:** add the four fields to `sealedResultFingerprint`, bump the domain to
`farmbench-sealed-result-v3` and `sealVersion` to 3, or cross-check them
against the sealed season manifest before ranking.

---

## SP-08 (Medium) - v1 score cards are provenance-sealed only and still enter leaderboards

**Where:** `src/farmbench/runner/results.ts#resultProvenanceFingerprint`
(607-611), `#validateRunResultRecord` (467-531, fingerprint check 481-490),
`#LeaderboardMedianRunSchema` (346-349), `#buildLeaderboard` (1160-1311).

**Evidence chain:** for a v1 record with provenance, the only seal is
`canonicalHash(provenance)`. The score is checked for internal arithmetic
(508-520) but never against the seal. `LeaderboardMedianRunSchema` is the union
of v1 and v2 records, so a v1 card can be a board's `medianRun`. A crafted v1
card can reuse an official provenance and carry an inflated but self-consistent
score.

**Impact:** the documented "seal" does not protect the score on a schema the
board still accepts (`lat.md/provenance-integrity.md` line 29-31 describes v1
as provenance-only and v2 as payload-bound, but both rank).

**Fix:** require `schemaVersion: 2` for leaderboard candidates, or extend
`validateRunResultRecord` to recompute a v1 card's score from its archive when
provenance is present.

---

## SP-09 (Medium) - No surface publishes the policy identity to the agent or operator

**Where:** `src/farmbench/tools/registry/observability.ts#getNavBreakdown`
(1447-1500), `src/farmbench/tools/registry/foundation.ts#runConfigReport`
(902-912), `src/farmbench/engine/observe.ts#buildObservation` (nav at
4391-4402), `src/_elysia/app/src/redact.ts#PROVENANCE_FIELDS` (26-45).

**Evidence chain:** no tool definition references `SCORING_POLICY_HASH`,
`SCORING_POLICY_VERSION` or `FORCED_LIQUIDATION_HAIRCUTS` (repo-wide search;
only `scoring.ts`, `attempt.ts`, `results.ts`, `production-verifiers.ts` and
tests reference the policy symbols). `get_nav_breakdown` exposes both bases and
`basisLabels` but no identity. The dashboard shows `scoringHash` as one flat
provenance string when a record has provenance. `get_season_manifest` can
incidentally echo `runConfigIdentity.scoringHash` from a persisted manifest
(foundation.ts 1044-1060).

**Impact:** the agent cannot see the policy hash, version or haircut table it is
scored under; orientation relies on inference and source reading.

**Fix:** add a read-only `get_scoring_policy` tool (phase `'*'`) returning
`{ version, hash, outcomeBasis, haircuts: { holding, forced }, basisLabels }`,
or extend `get_nav_breakdown` with a `scoring` section. Add a
`scoringIdentity` row to `src/_elysia/app/src/validity-summary.ts`.

---

## SP-10 (Medium) - Default leaderboard seed check degrades to an empty seed set

**Where:** `src/farmbench/runner/results.ts#committedPublicationSeeds`
(1479-1501), `#writeLeaderboard` (1504-1540), `#commitPublicationSeedsStrict`
(1542-1555), `#writeLeaderboardStrict` (1557-1597);
`src/farmbench/cli/commands/leaderboard.ts` 67, 73.

**Evidence chain:** `committedPublicationSeeds` reads the manifest with
`allowUnsealed: true` and swallows `ENOENT`, returning
`publicationSecretSeeds(undefined) = []`. `writeLeaderboard` then calls
`assertPublicArtifactDisclosesNoSeed(leaderboard, [])`, which only rejects
private key names. `writeLeaderboardStrict` is re-exported by
`src/farmbench/validity/disclosure.ts` (24-27) but has no production caller
(repo-wide search finds only its definition). The CLI's fallback
`exportLeaderboard` path (`leaderboard.ts` 73) is exactly the no-manifest case.

**Impact:** the seed scan on the normal board path is a no-op whenever the
manifest is missing.

**Fix:** make `writeLeaderboard` use `commitPublicationSeedsStrict` whenever a
season id is supplied and fail closed on a missing manifest; route the CLI
through `writeLeaderboardStrict`; add a test with a seed under a non-private key.

---

## SP-11 (Medium) - `get_season_manifest` hands effective seeds to the agent

**Where:** `src/farmbench/tools/registry/foundation.ts#invokeE2`
(`get_season_manifest`, 1044-1060), registry entry 257-264 (phase `'*'`, no
placeholder); `src/farmbench/season/orchestration.ts#AttemptManifest` (75
`seed`); `src/farmbench/runner/results.ts#publicationSecretSeeds` (1464-1477).

**Evidence chain:** the tool returns the raw parsed `SeasonManifestBundle`
(`manifests.ts` 12-27) including every attempt's effective `seed` and
`baseSeed`. `publicationSecretSeeds` treats any effective seed not equal to a
base seed (i.e. every replicate seed) as secret when scanning public artifacts.
No `stripPrivateArtifactFields` is applied to tool output. The tool also reads
`loadSettings().dataDir` rather than the session's data directory.

**Impact:** a model can read effective replicate seeds from the operator data
directory during a season - the same values the publication path hides.

**Fix:** project a seed-free manifest view (drop `seed`, keep the committed
`baseSeed`) or run the output through `stripPrivateArtifactFields`; use the
session data directory from the tool context.

---

## SP-12 (Medium) - Persisted run scores carry no policy identity

**Where:** `src/farmbench/persistence/migrations.ts` (`run_score`, line 82),
`src/farmbench/persistence/run-store.ts#scoreRunAtStop` (451-464),
`#readRunScore` (485+),
`src/farmbench/persistence/run-manager.ts#reconcileManagedRunResult`
(268-292).

**Evidence chain:** `run_score` stores `(run_id, outcome, score_json,
created_at)`. `score_json` is a `FarmScoreBreakdown` with no hash or version.
`reconcileManagedRunResult` rebuilds a v1 card with no provenance from that
row.

**Impact:** a stored score from an older policy is indistinguishable from a
current one and can be republished unattributed.

**Fix:** add `scoring_hash` and `scoring_version` columns in a new migration,
write `SCORING_POLICY_HASH` in `scoreRunAtStop`, and refuse to reconcile when
the stored hash differs from the live one.

---

## SP-13 (Low) - Doc-named `portableProvenanceView` has no caller

**Where:** `src/farmbench/runner/run-provenance.ts#portableProvenanceView`
(50-57); named in `lat.md/provenance-integrity.md#Manifest and result sealing`.

**Evidence chain:** repo-wide search finds only the definition; it is not in
`api-manifest.json` or any public barrel.

**Impact:** the documented `{ portableSeal, scoredFields }` view is not
reachable, so the docs describe a helper that does nothing.

**Fix:** wire it into the dashboard or validity summary that displays portable
seals, or remove the doc reference and the export.

---

## SP-14 (Low) - Growing-crop haircut authority is inverted

**Where:** `src/farmbench/engine/crop-valuation.ts#PROVISIONAL_GROWING_CROP_HAIRCUT`
(18) and `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`
(`growing: PROVISIONAL_GROWING_CROP_HAIRCUT`, 1061).

**Evidence chain:** the comment in `crop-valuation.ts` says scoring owns the
value and this file keeps a legacy alias, but `scoring.ts` imports the literal
from `crop-valuation.ts` (line 16). `lat.md/scoring.md#NAV and outcomes` says
`FORCED_LIQUIDATION_HAIRCUTS` is the sole growing-crop haircut authority.

**Impact:** editing the "alias" changes the scored forced-liquidation basis; the
documented ownership is backwards.

**Fix:** define the haircut in the scoring policy module and import it into
`crop-valuation.ts` as the alias (or delete the alias and update importers).

---

## SP-15 (Low) - `assertSeedDisclosure` has an unreachable false branch

**Where:** `src/farmbench/validity/disclosure.ts#assertSeedDisclosure`
(78-100).

**Evidence chain:** `assertPublicArtifactDisclosesNoSeed` (91) throws on any
leak before `containsSeasonSeed` (92) can set `seedAbsent = false`; the
returned report therefore always has `seedAbsent: true`.

**Impact:** the report field cannot express failure; callers reading it get a
misleading always-true value.

**Fix:** drop `seedAbsent` from `SeedDisclosureReport`, or catch the assertion
per artifact and record a real false.

---

## SP-16 (Low) - Short numeric seeds cause substring false positives

**Where:** `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed`
(838-846).

**Evidence chain:** the check is `stripped.includes(seed)` over the full
canonical JSON. A seed like `'2'` matches any digit 2 in NAV cents, day numbers
or ids. `src/farmbench/settings.ts#resolveSeed` returns `'1'` in the default
fixed mode, and callers may pass arbitrary seed lists.

**Impact:** fails closed (rejects a clean artifact) but can block legitimate
publication and hides real leaks in noise.

**Fix:** for seeds below a length threshold, match only quoted JSON string
values or typed seed fields; keep the raw substring scan for long seeds.

---

## SP-17 (Low) - V12 seed disclosure is conditional and absent from the default profile

**Where:** `src/farmbench/validity/gates.ts#MANDATORY_GATE_IDS` (325-336),
`#evaluateValidityGates` (477-603, V12 only when `evidence.disclosure` is
supplied, 590-601), `#evaluateDisclosure` (670-710);
`src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (63-149,
`profile: 'default' | 'strict' = 'default'`).

**Evidence chain:** V12 is not mandatory; a library caller using the default
profile and omitting `disclosure` gets `allowed: true` with no seed-disclosure
gate. The CLI passes `strict` unless `--profile default`
(`src/farmbench/cli.ts` 275-286), and `STRICT_RELEASE_GATE_IDS` (340-354)
requires all 13 gates.

**Impact:** seed-disclosure enforcement depends on the caller's profile.

**Fix:** make V12 mandatory whenever a season seed commitment is present, or
default `evaluatePublicationGate` to `strict` and require callers to opt into
`default`.

---

## SP-18 (Low) - No tamper-probe harness or field-level seal diagnostics

**Where:** `src/farmbench/runner/results.ts#verifySealedRunResultRecord`
(741-779).

**Evidence chain:** a mismatch throws one `TypeError('Invalid sealed run
result: provenance fingerprint does not match')` with no field name, and no
exported helper produces an original/tampered pair or a diff. The audit
prompt's tamper harness has no in-repo counterpart.

**Impact:** an operator cannot tell which sealed field drifted, and a tamper
probe must be hand-built.

**Fix:** export `diffSealedRunResult(record)` comparing each fingerprint input
field and include the differing field names in the error message.
