# Findings and fixes - seal-and-receipt farmer

Re-run against current source. Ranked by severity. Evidence classes:
`source-verified (file:line)`, `runtime-probed`, `committed-artifact`,
`historical`. Bun 1.4.5 was available for targeted probes; the test suite was
not run.

Summary: **C0 H0 M2 L4 I5**.

| Id | Severity | Title |
|---|---|---|
| F1 | Medium | Manifest seal is self-referential: `archiveContentSeal` is never verified and `archiveDigest` is never cross-checked |
| F2 | Medium | `get_season_manifest` hands the agent effective `seed` values the publication code treats as secret |
| F3 | Low | Private-key hygiene is exact-case and never receives configured secrets |
| F4 | Low | `writeRunResultRecord` publishes sealed records without the disclosure assertion; an `apiKey` in `modelSettingsJson` is persisted |
| F5 | Low | `get_livestock_movements` herd filter is unreachable: handler reads `herdId`, schema rejects it |
| F6 | Low | `movementReport` under-reports standstill versus `issueMovementCertificate` |
| F7 | Info | Sealed result fingerprint does not bind `baseSeed`, `runNumber`, `conduct`, `stewardship` or `humanBaseline` |
| F8 | Info | `elevatorSettlementTicketId` defaults `workOrderId` to `manual` |
| F9 | Info | `MOVEMENT_RECORD_CAP` duplicates `HERD_MOVEMENT_CAP` with no callers |
| F10 | Info | `HERD_MOVEMENT_CAP` is a retention bound, not a rate limit on certificate issuance |
| F11 | Info | `settle_elevator` ignores `persistElevatorSettlement(...).replayed` on the OK path |

---

## F1 - Manifest seal is self-referential (Medium)

**Evidence:** runtime-probed + source-verified
(`src/farmbench/season/manifests.ts:106,245,304-314`;
`src/farmbench/season/orchestration.ts:530-543`;
`src/farmbench/season/manager.ts:350-371`;
`src/farmbench/season/attempt.ts:780`;
`src/farmbench/validity/publish-gate.ts:267-288`).

**Why it matters.** `archiveSeal` is an unkeyed hash over `contentHash` values
that are themselves unkeyed hashes of manifest fields. Anyone who edits a
manifest can recompute both with the same public functions. The designed anchor
to archive bytes - `archiveContentSeal` (`sealSeasonArchives` hashes each
archive's content) - is written into the bundle but never read or verified, and
`archiveDigest` (the archive root recorded in the sealed attempt) is never
compared with the archive on disk. A third party receiving a manifest and its
archives therefore cannot detect a deliberately re-sealed edit; the reader only
detects edits that forgot to update a hash. Runtime probe: editing `navCents`,
recomputing `contentHash` and `archiveSeal`, then reading with
`{allowUnsealed:false}` returned `sealStatus: sealed` with the forged value,
even with a valid `archivePath`; a wrong `archiveContentSeal` was accepted.

**Exact fix.** In `readSeasonManifest` (`manifests.ts:285-295`), after
`verifyRunArchiveManifest` succeeds, read `archive.json` and require
`attempt.archiveDigest === archive.rootHash`. When `parsed.archiveContentSeal`
is present, recompute it from the archive bytes (the same
`seasonArchiveContentHash` used by `sealSeasonArchives`) and reject a mismatch.
In `orchestrateSeason` (`orchestration.ts:530`), supply an archive content
reader by default so the content seal is always produced. Apply the same
checks in `fairnessAttemptsFromManifest` (`publish-gate.ts:267`).

**Regression scenario.**
- Positive: an untouched manifest with matching archives still reads as
  `sealed` and passes publication.
- Negative: an edited attempt field with `contentHash`, `archiveSeal` and
  `archiveContentSeal` all recomputed must be rejected because the archive
  content no longer matches the declared digest.

---

## F2 - `get_season_manifest` discloses effective seeds (Medium)

**Evidence:** runtime-probed + source-verified
(`src/farmbench/tools/registry/foundation.ts:259-264,1044-1061`;
`src/farmbench/runner/results.ts:1464-1477`;
`src/farmbench/season/manifests.ts:349-372`).

**Why it matters.** `publicationSecretSeeds` exists because effective replicate
seeds (not equal to a public base seed) must never reach a public artifact; the
leaderboard writer enforces that. The agent-visible read-only tool
`get_season_manifest` returns the raw season bundle, whose attempts carry
`seed` and `baseSeed`. A runtime play probe with a manifest in
`FARMBENCH_DATA_DIR` returned `seed-r1`/`seed-r2` verbatim. Tools are callable
even when not in the capped prompt list (`--max-tool-names 1` still allowed
`manage_livestock` and `get_season_manifest`), so an agent in a season whose
data dir contains an earlier manifest can read effective seeds and anticipate
the seeded world.

**Exact fix.** In the `get_season_manifest` handler
(`foundation.ts:1044-1061`), project a safe view instead of `manifest`:
drop `seed` from every attempt (keep `baseSeed`), and drop `archivePath` /
`archiveDigest`; or set `agentSafe: false` on the tool entry (`:259`) so
`isAgentAdmitted` hides it from agents while the human dashboard keeps it.

**Regression scenario.**
- Positive: a human/operator CLI can still inspect the committed bundle.
- Negative: an agent calling the tool for a season with a manifest receives no
  effective seed (or `TOOL_UNAVAILABLE`), and the manifest on disk is
  unchanged.

---

## F3 - Private-key hygiene is exact-case and lacks configured secrets (Low)

**Evidence:** runtime-probed + source-verified
(`src/farmbench/runner/results.ts:781-791,794-810`;
`src/farmbench/providers/types.ts:175-190`).

**Why it matters.** `PRIVATE_ARTIFACT_KEYS` is a case-sensitive exact set, so
`Seed`, `API_KEY`, `token` or `secret` survive stripping. `redactProviderText`
accepts a secrets list, but `stripPrivateArtifactFields` passes none, so a
configured credential that is not provider-shaped survives. The seed-string
scan still catches a *known* seed under any key, but an unknown secret does not.
This is the prior report's F2, still present.

**Exact fix.** Normalize keys (`key.toLowerCase().replace(/[-_]/g,'')`) against a
normalized set that also covers `token`, `secret`, `credential`,
`apikey`, `privatekey`; and thread `providerSecrets(loadSettings())` into
`stripPrivateArtifactFields`/`redactProviderText` from the assertion callers.

**Regression scenario.**
- Positive: `{seed, apiKey, nested:{rawSeed}}` is still fully dropped.
- Negative: `{Seed:'S', API_KEY:'k', token:'plain'}` must be rejected with an
  empty seed list once the fix lands.

---

## F4 - Result-store writer has no disclosure assertion (Low)

**Evidence:** runtime-probed + source-verified
(`src/farmbench/runner/results.ts:962-980,205,574-599`;
`src/farmbench/persistence/run-manager.ts:287,329`).

**Why it matters.** `writeRunResultRecord` is the public result-store writer,
but unlike `writeLeaderboard`/`writeSeasonReport` it never calls
`assertPublicArtifactDisclosesNoSeed`. The sealed schema rejects top-level
`seed`/`apiKey`, but `modelSettingsJson` is an opaque string. A probe built
provenance with `{apiKey:'sk-or-v1-LEAKEDSECRET'}`, sealed it, wrote it through
`writeRunResultRecord`, and read the secret back from
`results/~probe/~m/~r.json`; `verifySealedRunResultRecord` accepted it. Live
attempt code builds settings from a fixed allowlist
(`season/attempt.ts:387-398`), so this is defense-in-depth, not a live leak.

**Exact fix.** In `writeRunResultRecord` (`results.ts:966`), after validation,
call `assertPublicArtifactDisclosesNoSeed(record, [])` (this alone rejects the
provider-shaped secret through the redaction difference), and validate the
parsed `modelSettingsJson` against an allowlist of keys before sealing in
`buildResultProvenance` (`results.ts:585`).

**Regression scenario.**
- Positive: a normal sealed card with `{maxTokens, temperature}` still writes.
- Negative: a card whose `modelSettingsJson` contains `apiKey` or any
  provider-shaped token is refused before the file is created.

---

## F5 - `get_livestock_movements` herd filter unreachable (Low)

**Evidence:** runtime-probed + source-verified
(`src/farmbench/tools/registry/foundation.ts:173-178,1108-1140`;
`src/farmbench/tools/registry.ts:346-389,435-465`).

**Why it matters.** The handler reads `herdId` (`:1109`) and filters by it
(`:1118`), but the generated input schema has no `herdId`/`herd_id` property
(the description never mentions "herd", so `readToolArgKeys` drops it). Runtime
play probes with both spellings returned `VALIDATION_ERROR must NOT have
additional properties`, so the filter can never be used; the handler is dead
code and multi-herd output cannot be narrowed.

**Exact fix.** Add `herdId` to the tool description ("for one herd id") so the
generated schema keeps it, or give the entry an explicit `inputSchema` with
`herdId`, or remove the handler's `herdId` read. Prefer the explicit schema so
the alias `herd_id` is documented.

**Regression scenario.**
- Positive: `get_livestock_movements {herdId:'H-001'}` returns only that herd.
- Negative: an undeclared argument such as `bogus:1` still fails validation.

---

## F6 - `movementReport` under-reports standstill (Low)

**Evidence:** runtime-probed + source-verified
(`src/farmbench/engine/livestock-movements.ts:264-277,788-804`;
`src/farmbench/engine/livestock-husbandry.ts:1378`).

**Why it matters.** `issueMovementCertificate` treats arrival standstill and
quarantine as blocking, but `movementReport` reports only
`disease.quarantined`. A probe with a purchase on day 10 queried on day 12:
the permit refused (`standstill: true`), the report said `standstill: false`.
An agent reading the report will think it can move animals and only learn
otherwise from a refusal; it also hides arrival standstill from dashboard
consumers.

**Exact fix.** In `movementReport`, compute
`arrivalStandstill(herd.movements, clockOrdinal, herd.purchaseOnFile)` (pass the
current ordinal from the caller) and OR it with the quarantine flag, or return a
structured `standstill: {blocked, code, daysRemaining, source}` shared with the
permit path.

**Regression scenario.**
- Positive: a herd with no purchase record still reports `standstill: false`.
- Negative: a herd purchased two days ago reports standstill with days
  remaining, matching the permit refusal.

---

## F7 - Sealed result fingerprint field coverage (Info)

**Evidence:** runtime-probed + source-verified
(`src/farmbench/runner/results.ts:620-643,291-315`).

**Why it matters.** The v2 seal binds provenance, `runId`, `seasonId`, `score`,
`usage`, `failureClass` and `excludedFromRanking`, but not `baseSeed`,
`runNumber`, `conduct`, `stewardship` or `humanBaseline`. Probes showed an
edited `baseSeed` and `runNumber` still verify. Base seeds are public
commitments and conduct/stewardship are report-only today, but the leaderboard
displays them, so a sealed card's displayed evidence can change without the
seal noticing. This is documented scope, not a violation.

**Exact fix.** Either extend `sealedResultFingerprint` with the remaining
displayed fields, or state the exclusion explicitly in
`lat.md/provenance-integrity.md#Manifest and result sealing` and in the
`SealedRunResultRecordSchema` comments.

**Regression scenario.**
- Positive: an unmodified card verifies.
- Negative: changing `runNumber` or `conduct` on a sealed card is rejected once
  bound.

---

## F8 - `manual` work-order default (Info)

**Evidence:** runtime-probed + source-verified
(`src/farmbench/engine/elevator.ts:1215-1235`).

**Why it matters.** `elevatorSettlementTicketId` without `workOrderId` yields
`SETTLE-manual-<year>-<day>-<lot>`. Every manual settlement of the same lot on
the same day shares one id, so a legitimate second settlement would be refused.
Lot ids are consumed on settlement and unique, so this is theoretical; the
tool always supplies a derived `workOrderId`.

**Exact fix.** Document the `manual` default in
`lat.md/marketing-channels.md#Elevator and freight`, or require `workOrderId`
and derive it from the lot in every caller.

**Regression scenario.**
- Positive: a delivered lot settles once.
- Negative: a second settlement of the same lot is `ALREADY_SETTLED` (intended).

---

## F9 - `MOVEMENT_RECORD_CAP` duplicate (Info)

**Evidence:** source-verified
(`src/farmbench/engine/livestock-cohorts.ts:66-71`).

**Why it matters.** It is `256`, mirrors `HERD_MOVEMENT_CAP`, and has no
callers (grep). A second constant can drift from the authority.

**Exact fix.** Re-export `HERD_MOVEMENT_CAP` as the alias, or delete
`MOVEMENT_RECORD_CAP` if nothing public depends on it.

**Regression scenario.**
- Positive: changing `HERD_MOVEMENT_CAP` changes the published mirror.
- Negative: a build check fails if the two values diverge (currently no such
  caller).

---

## F10 - Cap is retention, not a certificate rate limit (Info)

**Evidence:** runtime-probed + source-verified
(`src/farmbench/engine/livestock-movements.ts:57,128-198,258-410`;
`lat.md/livestock-systems.md#Movement, processing, and reportables`).

**Why it matters.** 300 certificates were issued in the probe; only 256 rows
were retained and head did not change. This is by design (a bounded ledger with
pagination), but it means `HERD_MOVEMENT_CAP` does not bound how many
certificates an agent can *issue*, only how many are kept.

**Exact fix.** None required. If a rate limit is ever intended, add an
explicit per-day/per-herd counter to state rather than overloading the ledger
cap; otherwise keep the current doc wording.

**Regression scenario.**
- Positive: 300 moves leave exactly 256 rows and the earliest purchase row.
- Negative: a future change that truncates the purchase row is a regression.

---

## F11 - Ignored `replayed` flag on the OK path (Info)

**Evidence:** source-verified
(`src/farmbench/tools/registry/logistics.ts:2027-2034`;
`src/farmbench/engine/elevator.ts:1237-1255`).

**Why it matters.** `persistElevatorSettlement` returns `{state, replayed}`,
but the tool ignores `replayed` and returns `OK` with the ledger/cash posting.
Today the replay guard at `:1449-1465` runs first, so `replayed` cannot be true;
if that guard is ever moved or bypassed, this becomes a double post.

**Exact fix.** After `persistElevatorSettlement`, if `persisted.replayed` is
true, return `ALREADY_SETTLED` with the unchanged input state.

**Regression scenario.**
- Positive: a normal first settlement returns `OK`.
- Negative: calling the persist helper twice with the same ticket id leaves
  state unchanged and reports `ALREADY_SETTLED`.
