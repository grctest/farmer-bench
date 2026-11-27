# Step 5 — Keep wall-clock timing out of state and hashes

Spec §3.5: ensure no elapsed time, timestamp, or wall-clock value enters state
or a canonical hash. `lat.md/design-decisions.md#Determinism first:7-11` is the
authority: "wall-clock time is excluded from state and hashing";
`lat.md/provenance-integrity.md:7-11,19-23` requires stable canonical identity.

## 5.1 What is clean

- Simulated time in `FarmState` is seed-addressed clock (year/day/phase/tick),
  not wall clock; `stateHash` is computed at `season/attempt.ts:610` and its
  input never includes `Date.now()`/`performance.now()`.
- The earlier F-03 fix is real: `SCORED_ATTEMPT_FIELDS`
  (`season/manifests.ts:27-70`) no longer contains `latencyMs`,
  `attemptWarnings`, or `contextError`, and `scoredAttemptCore`
  (`:78-89`) projects only that allow-list into
  `attemptContentHash` (`:98-104`). `generatedAt` stays on the bundle
  (`:11-25,122-159`) and is injectable (`season/orchestration.ts:129-130`),
  matching `lat.md/season-workflows.md:13-17`.
- Wall-clock reads in the provider/session path are confined to evidence:
  adapter `Date.now() - started` (`openrouter.ts:100,152`; `ollama.ts:71,126`),
  session failure latency (`session.ts:650,721-723`), HTTP-date retry hints
  (`types.ts:104-129`), telemetry `startedAt`/`completedAt` (`session.ts:603,
  635,690,708`), and journal `at` timestamps (`progress.ts:44-48`). None of
  these is in `FarmState`.

## 5.2 Remaining leak: the scored core still absorbs wall clock / environment

`SCORED_ATTEMPT_FIELDS` still includes the following (line numbers from
`season/manifests.ts:27-70`):

| Field | Line | Why it is not deterministic |
|---|---|---|
| `archiveDigest` | 64 | `attempt.ts:727` sets it to `archive.rootHash`. `buildRunArchive` hashes every file in the run directory (`persistence/archive.ts:137-158`); `run.sqlite` is **not** excluded (only `-wal`, `-shm`, `run.lock` at `:43-49`) and contains `created_at` rows written with `new Date().toISOString()` (`run-store.ts:324,431-438,617-645,647-708,866-869,982-993`; `snapshot-storage.ts:84-93`), as does `run-manifest.ts:63`. Two same-seed runs therefore have different digests. |
| `archivePath` | 63 | `attempt.ts:723` builds `join(opened.directory, 'archive.json')` from the absolute `dataDir`, so the hash changes with the storage location. |
| `harnessErrors` | 66 | `HarnessFault.stack` (`core/errors.ts:159-164,183-193`) is a runtime stack with environment-specific paths/line numbers. |
| `contextSource`, `contextTokens`, `contextDegraded` | 53-55 | `discoverObservationChars` returns `source: 'fallback:list-error'`, `contextTokens: null`, `degraded: true` on a transient `listModels` failure (`session.ts:275-285`); these flow into the manifest at `attempt.ts:561-564`. Note `contextError` was excluded but its sibling indicators were not. |
| `preflight` | 61 | Carries provider `errors`/`warnings` strings produced from transient listing/invoke failures (`orchestration.ts:501-538`, `preflight.ts:207-238`). |
| `harnessError` | 65 | `attempt.ts:202,251` stores the raw `error.message`, which may embed absolute paths. |

`writeSeasonManifest` recomputes each `contentHash` with
`attemptContentHash(attempt)` (`manifests.ts:197-201`) and folds those into
`archiveSeal` (`:209-213`), so the non-determinism propagates to the whole
season seal. `readSeasonManifest` re-verifies those hashes (`:260-299`) and
`readResumableManifests` reuses only hash-valid manifests
(`season/progress.ts:116-123`), so a change to the projection is a format
change, not a silent relaxation.

**Effect:** `stateHash`, score, NAV and rankings remain deterministic; only
persisted attempt seals (`contentHash`, `archiveSeal`) drift for runs with an
archive or harness/discovery evidence. This is the same class of defect as the
already-fixed F-03 but at a deeper layer, and it was missed by that fix.

## 5.3 Proposed fix (text only; see A-01)

1. Split `SCORED_ATTEMPT_FIELDS` into a deterministic scored core (identity,
   outcome, `score`, `navCents`/`navBasis`, `stateHash`, `usage`,
   `promptTemplateHash`, `modelSettings`, `stance`, `conduct`, `stewardship`,
   `simulatedDays`, `providerDays`, `phasesCompleted`, round counters) and an
   evidence-only group (`archivePath`, `archiveDigest`, `harnessError`,
   `harnessErrors`, `preflight`, `contextSource`/`contextTokens`/
   `contextDegraded` when `fallback:list-error`, `attemptWarnings`,
   `telemetryErrors`, `latencyMs`, `generatedAt`).
2. Keep the evidence fields on `AttemptManifest` for audit; compute
   `attemptContentHash` from the deterministic core only. `archiveDigest`
   can still bind the archive through `verifyRunArchiveManifest`
   (`manifests.ts:266-285`) without being sealed into the content hash.
3. Update `writeSeasonManifest`/`readSeasonManifest`/`readResumableManifests`
   together and add a compatibility path or version bump so existing sealed
   manifests remain readable; regenerate any golden/reference artifact only
   after operator approval.
4. Add a regression test beside `tests/unit/season/manifest-seal.test.ts`
   asserting two manifests differing only in `archivePath`, `archiveDigest`
   or `harnessErrors[].stack` hash identically while a `navCents` change still
   changes the hash.
5. Do **not** alter `core/canonical.ts#canonicalHash`, state hashing, the
   canonical system order, or no-op golden fixtures.
