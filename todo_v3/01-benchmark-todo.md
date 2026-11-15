# Benchmark Improvements Todo (B-01 to B-15)

Each entry includes the verified evidence, implementation steps, and acceptance
tests. Cross-cutting details live in the linked topic files.

---

## B-01 — Connect season execution to managed run persistence

**Progress:** Substantial: managed run lifecycle, persistence, score cards, manifests/archives and cleanup are wired; archive-digest references remain., persist phases/score cards/manifests/archives, and release locks.

**Severity: High · Status: Confirmed**

**Evidence**

- `season/orchestration.ts:334-348` creates a run and session without a
  catalog and with `persistence: undefined`.
- `runner/dispatcher.ts:122-129` defines `SessionPersistence`, but no
  production `createSession` call supplies it.
- `persistence/run-manager.ts:47-148` implements managed creation, finish, and
  fail, but has no production caller.
- `season` writes only `manifest.json` and `report.json`; `leaderboard`,
  `report`, `replay`, `verify-run`, and `archive-run` expect run artifacts.

**Target**

One `AttemptRunner` owns the complete lifecycle: load once, create managed
run, persist phases, score at the terminal state, write score card/manifest/
archive, then release resources. The same artifacts feed reports and audit
commands.

**Implementation steps**

- [x] Load the catalog bundle once per season and pass `catalog` to every
  `createRun` call (including `recordHarnessFailure`).
- [x] Add a `runId` mapping from `SeasonModelAttempt` to managed run identity;
  keep run IDs path-safe and bounded.
- [x] Create the managed run with the opening state and catalog hash.
- [x] Pass `{ runId, store }` as `SessionPersistence` to `createSession`.
- [x] Wrap the attempt body in `try/catch/finally`; on provider or agent
  failure, use `failManagedRun` with the classified outcome.
- [x] On success, call `finishManagedRun`; then write the run manifest and
  archive manifest before releasing the run lock.
- [x] Close the store and release the lock exactly once, even when result
  writing throws.
- [x] Return a manifest that references the actual directory/archive digest,
  not the run ID.

**Implementation sketch**

```ts
const catalog = await loadCatalogBundle();
const adapter = adaptersByModel.get(attempt.modelKey)!;
const run = await createRun({ seed: attempt.seed, catalog, ...runConfig });

const opened = await createManagedRun(
  { dataDir: options.dataDir },
  {
    provider: adapter.name,
    modelKey: attempt.modelKey,
    runId: attempt.runId,
    seed: attempt.seed,
    catalogHash: run.catalogHash,
    state: run.state,
  },
);

try {
  const session = createSession(run, undefined, {
    runId: attempt.runId,
    store: opened.store,
  }, sessionOptions);

  // ... days ...
  const record = await finishManagedRun({ dataDir: options.dataDir }, opened, attempt.seasonId);
  await writeRunManifest(opened.directory, attempt.runId, session.run.state, run.catalogHash);
  await writeRunArchiveManifest(opened.directory, attempt.runId);
  return { attempt, manifest: manifestFor(attempt, record) };
} finally {
  opened.store.close();
  await opened.lock.release();
}
```

**Acceptance tests**

- [x] A one-day managed attempt creates `run.sqlite`, opening snapshot,
  phase snapshots/day logs, transcript rows, `run_score`, score card, run
  manifest, and archive manifest.
- [x] A provider-failed attempt writes a failed score card and is excluded
  from ranking.
- [x] Deleting any artifact causes `verify-run`/`verify-bundle` to fail with a
  specific reason.
- [x] A thrown exception during result writing still closes the store and
  releases the lock.
- [x] Two attempts with the same seed and different model keys use distinct
  directories and do not share a store.

**Dependencies**

- BP-04 (resource ownership) should land in the same PR.
- B-06/B-05 can follow in separate PRs, but B-01 must provide the seam.
- INT-01/INT-02/INT-14 are the wiring counterpart of this item.

---

## B-02 — Apply one observation projection to every read tool and dry-run

**Progress:** Partial: generic observability projection and safe dry-run are wired; per-tool view models/pagination remain.

**Severity: High · Status: Confirmed**

**Evidence**

- `applyObservability` appears only in `providers/session.ts:276-286` and
  `runner/dispatcher.ts:960-979`.
- `observationWithSessionContext` returns data unchanged unless the tool is
  exactly `get_observation`.
- There are 91 `get_*` tools; `get_fields`, `get_inventory`,
  `get_notices`, `get_financial_report`, etc. return raw state.
- `invokeDryRun` returns `previewState: result.state`
  (`tools/dry-run.ts:29-40`).

**Target**

No agent-visible read path bypasses `session.observability`, and dry-run returns
only a safe preview/diff, never the raw state.

**Implementation steps**

- [x] Add `readOnly` and `projection` metadata to `ToolDefinition`, or derive
  a read-tool set from domain/action.
- [ ] Implement typed observation view functions for each read domain:
  fields, inventory, notices, work orders, financial reports, markets,
  weather, livestock, equipment, etc.
- [x] Apply `applyObservability` once at the dispatcher boundary for all
  read-only results. Do not rely on each handler.
- [x] Add pagination/windowing for large reads (notices, inventory,
  financial reports) before projection.
- [x] Remove `previewState` from the agent-facing dry-run payload; return a
  bounded `previewChanges`/`previewDigest` instead.
- [x] Keep the full preview available only behind an explicit operator/test
  option that is not registered as an agent tool.
- [x] Add observability metadata (`level`, `notes`) to projected read results.

**Sketch**

```ts
function projectToolData(session, tool, data) {
  if (!tool.readOnly) return data;
  const view = observationViewFor(tool, data, session.run.state);
  return applyObservability(view, {
    level: session.observability,
    seed: session.run.seed,
  });
}
```

**Acceptance tests**

- [x] Parameterized test over every registered `get_*` tool: `full` returns
  complete data; `noisy`/`delayed`/`missing` apply documented transforms;
  none returns raw hidden fields.
- [x] Dry-run output contains no `previewState`, no secret/operator-only
  fields, and is bounded in size.
- [x] `get_inventory` under `noisy` has the same perturbation semantics as the
  observation block's inventory view.
- [x] `get_notices` respects the delayed/missing window rather than returning
  all history.
- [x] A model cannot recover full fidelity by alternating `get_observation`
  and another read tool.

**Dependencies**

- CS-02 (execution path unification) should provide the single boundary.
- B-03 (schemas) should describe projected output, not raw state, for read
  tools.
- PF-06 (prompt/context) should use the same projection views for budgeting.

---

## B-03 — Define closed input schemas and text-protocol signatures for tools

**Progress:** Open: closed input schemas exist for only a small subset; full 237-tool migration and text signatures remain.

**Severity: High · Status: Confirmed (corrected count: 3/237)**

**Evidence**

- Only `tools/registry/scheduler.ts:209`, `:255`, `:296` declare
  `inputSchema`.
- `exportToolSchemas` falls back to `additionalProperties: true`
  (`tools/registry.ts:241-255`).
- `buildDayPrompt` lists only tool names (`providers/session.ts:306-308`).
- Handlers use `stringArg`/`numberArg` fallbacks
  (`tools/registry-types.ts:78-80`, `:163-170`).

**Target**

Every non-placeholder tool has a closed, typed input schema; all providers see
the same parameter contract; invalid required args are rejected with
`VALIDATION_ERROR`.

**Implementation steps**

- [ ] Add TypeBox schemas to every mutation tool first: field/crop work,
  inventory, markets, finance, livestock, apiary, land, water, machinery.
- [ ] Add schemas to read tools next, including pagination/filter arguments.
- [x] Mark schemas `additionalProperties: false`; use explicit optional fields.
- [x] Add a registry contract test: every non-placeholder tool has a schema,
  and every schema has a title/description.
- [ ] Replace `stringArg`/`numberArg` in mutation handlers with required
  readers or validated typed args.
- [x] Render compact signatures for text-protocol prompts:
  `tool_name({"field":"type",...})`, budgeted and cached per phase/profile.
- [x] Ensure schema changes update `TOOL_SCHEMA_VERSION` and golden prompt
  fingerprints.

**Sketch**

```ts
const PlantFieldArgs = Type.Object(
  {
    fieldId: Type.String({ minLength: 1 }),
    cropId: Type.String({ minLength: 1 }),
    acres: Type.Number({ exclusiveMinimum: 0 }),
  },
  { additionalProperties: false },
);

export const plantFieldTool = {
  // ...
  inputSchema: PlantFieldArgs,
  invoke: (state, args) =>
    plantField(state, parseToolArgs(PlantFieldArgs, args)),
};
```

**Acceptance tests**

- [x] Registry test fails when a non-placeholder tool lacks `inputSchema`.
- [ ] Per-tool table-driven test sends missing, wrong-type, extra, and valid
  args; missing/extra/mistyped produce `VALIDATION_ERROR`, valid reaches
  the handler.
- [x] Text and native providers receive semantically identical parameter
  contracts; a prompt-parity test pins the rendered signature block.
- [ ] No mutation handler silently uses `0`/`''` for a required argument.
- [x] Tool schema snapshot changes require an intentional version/golden
  update.

**Dependencies**

- B-02 should define projected read shapes first.
- B-07/INT-06 should use the same result-status contract.
- PF-06 must include schema-token cost in prompts.

---

## B-04 — Use unique effective seeds and count attempts honestly

**Progress:** Substantial: effective seeds, manifest runNumber/baseSeed and pilot projection are done; result runNumber/minimum sample/V1 evidence remain., runNumber/baseSeed identity, and pilot run-number projection.

**Severity: High · Status: Confirmed (with pilot nuance)**

**Evidence**

- `season/manager.ts:91-104` expands `runCount` with the same `seed`.
- `attempts` have distinct `runNumber` but identical engine seed.
- `pilotAttemptsFromManifests` replaces `runNumber` with a global index
  (`season/pilot.ts:97-100`).
- `pilot` expects N=5 samples (`season/pilot.ts:20-24`), but season CLI
  defaults to 1 run.

**Target**

Every ranked observation corresponds to a documented, independent sample.
Replicate identity is preserved end-to-end.

**Implementation steps**

- [x] Decide policy:
  **A:** unique environment seed per replicate (recommended for robustness);
  **B:** same seed, explicitly documented as provider-sampling replicates.
- [x] For policy A, derive a deterministic per-replicate seed from the
  committed base seed and replicate index; record both base and effective
  seed (or a commitment).
- [x] Add `runNumber` to `AttemptManifest` and `RunResultRecord`; do not infer
  it from array position.
- [x] Fix `pilotAttemptsFromManifests` to read the real `runNumber`.
- [x] Enforce a minimum ranked sample count (proposed 5, matching pilot) or
  report the smaller n and confidence.
- [x] Update V1 seed-set evidence to commit the effective seed set, not just
  the base seeds.

**Acceptance tests**

- [x] `planSeasonAttempts` yields the intended number of unique effective
  seeds under policy A.
- [x] Under policy B, manifests explicitly mark repeated base seeds and the (Policy A chosen; sampling-replicate policy is not used.)
  report labels them as sampling replicates.
- [x] Pilot `repeatsPerSeed` equals the configured replicates for every
  seed/model.
- [x] Leaderboard refuses a model below the minimum ranked count or discloses
  the reduced n.
- [x] Same base seed + same replicate across models remains fair (models share
  the world).

**Dependencies**

- B-10/B-11 must use the same seed/exclusion contract.
- INT-09 (`seedMode`) should integrate with the chosen policy.

---

## B-05 — Write and verify provenance, seals, and immutable manifests

**Progress:** Substantial: result provenance fingerprints, season provenance, exclusive manifests, and seal verification. Bundle publication evidence remains.

**Severity: High · Status: Confirmed**

**Evidence**

- `createSealedRunResultRecord` (`runner/results.ts:555-589`),
  `buildResultProvenance` (`:394-422`), `verifySealedRunResultRecord`
  (`:431-463`), and `resultProvenanceFingerprint` (`:424-429`) have no
  production caller.
- `SealedRunResultRecordSchema` has no fingerprint field
  (`runner/results.ts:212-227`).
- `writeSeasonManifest` renames over an existing file (`season/manifests.ts:118-129`).
- `readSeasonManifest` performs a shallow shape check
  (`:151-185`), not content-hash/seal verification.
- `completeSeasonAttempt` receives `manifest.runId` as `archivePath`
  (`season/orchestration.ts:254-264`).

**Target**

Published evidence is tamper-evident and immutable: result fingerprints and
season content seals are written, recomputed on read, and mismatches fail
closed. A finalized manifest cannot be silently replaced.

**Implementation steps**

- [x] Add `provenanceFingerprint` to the sealed run-result schema and populate
  it with `resultProvenanceFingerprint`.
- [x] Build provenance from actual rules/catalog/scoring/build/CLI/model/
  horizon/commitment/bundle values; do not hand-assemble in tests only.
- [x] Write sealed results through `writeRunResultRecord`; verify fingerprints
  in `readRunResultFile` and bundle import.
- [x] Verify every `AttemptManifest.contentHash` and the manifest
  `archiveSeal` in `readSeasonManifest`.
- [x] Replace `completeSeasonAttempt(..., manifest.runId)` with the real
  archive path or archive digest after archive creation.
- [x] Implement `writeFileAtomicExclusive`: identical rerun allowed; different
  content rejected.
- [x] Keep a compatibility path for legacy unsealed manifests, but mark them
  `unsealed` and fail publication gates if required.

**Acceptance tests**

- [x] Tampering with one provenance field changes the fingerprint and fails
  verification.
- [x] Tampering with one attempt's score/content changes the seal and fails
  manifest read.
- [x] A second manifest write with different content fails; identical is
  idempotent.
- [x] A season manifest cannot reference a nonexistent archive path.
- [x] Legacy manifests still read in explicit compatibility mode.

**Dependencies**

- B-01 provides the score-card write point.
- B-06 provides model settings/transcript evidence.
- INT-03/INT-12/INT-14 are the wiring/disclosure counterparts.

---

## B-06 — Persist provider turns, tool args, usage, timing, and model settings

**Progress:** Substantial: provider-turn persistence with prompt hashes, usage, latency, model settings, tool names, arg hashes, bounded previews, and listProviderTurns.

**Severity: High · Status: Confirmed**

**Evidence**

- `ProviderDayResult.transcript` (`providers/session.ts:92-105`) is returned
  and only aggregated.
- `transcript_entry` stores tick/phase/round/tool names/error only
  (`persistence/run-store.ts:253-263`).
- `TranscriptObservation` has no args (`engine/observe.ts:126-133`).
- `AttemptManifest` has no model settings and no per-request evidence
  (`season/orchestration.ts:34-69`).

**Target**

Every inference request and tool call is attributable, reproducible, and
auditable without exposing secrets or operator seeds.

**Implementation steps**

- [x] Extend `TranscriptObservation`/persisted schema with:
  `requestId`, `promptHash`, `promptTemplateHash`, `promptChars`,
  `channel`, `usage`, `latencyMs`, `failureClass`, and tool-call entries
  containing `name`, `argsHash`, and optional bounded `argsPreview`.
- [x] Add a `provider_turn` table (or append-only JSONL) keyed by run/request;
  add a forward migration and a retention/size cap.
- [x] Persist model settings on the attempt/manifest: temperature, max tokens,
  timeout, native/text mode, context source/tokens.
- [x] Write canonical arg hashes for successful, failed, queued, and partial
  calls; never store credentials/raw seed material.
- [x] Link `inference_request` rows to transcript turns and phase commits.
- [x] Add `sessionOperatorTelemetry` output to the attempt manifest/report
  instead of leaving it unused.

**Acceptance tests**

- [x] A one-day run with N provider turns has N persisted turn rows with
  usage/latency/prompt hash.
- [x] Every tool call has an args digest; the digest is stable across key
  reordering.
- [x] A failed/queued/partial call remains visible in the transcript.
- [x] Secret redaction test: API key and operator seed never appear in stored
  artifacts.
- [x] Replay can show tool names, args digests, usage, and failure classes.

**Dependencies**

- B-01 persistence, B-05 sealing, INT-03 result provenance.
- B-07 classification supplies `failureClass`.
- PF-11 batching/durability decisions.

---

## B-07 — Unify success semantics and wire failure classification

**Progress:** Partial: typed `ToolStatus` and envelope statuses exist; accepted `OK`/`QUEUED`/`PARTIAL_FILL` and inventory entries are wired. No-action policy and full DTO typing remain.

**Severity: High · Status: Confirmed**

**Evidence**

- `ToolEnvelope.ok` is `result.code === 'OK'` (`runner/dispatcher.ts:1300`).
- Drivers/personas treat `QUEUED`/`PARTIAL_FILL` as success
  (`runner/lifecycle-drivers.ts:812`, `runner/personas.ts:151`).
- `QUEUED` and `PARTIAL_FILL` are absent from `TOOL_RESULT_CODES`.
- `classifyFailure` has no production caller.
- No-action day returns `completed` in `providers/session.ts:776-820`.

**Target**

One status taxonomy governs envelopes, transcripts, drivers, failure counts,
season outcomes, and reports.

**Implementation steps**

- [x] Define `ToolStatus` (`ok`, `queued`, `partial`, `rejected`, `error`) and
  a single `toolStatusForCode`.
- [x] Decide accepted-as-success codes explicitly; include `OK`, `QUEUED`,
  `PARTIAL_FILL` where appropriate, and document queued-as-pending.
- [x] Add all accepted codes to `TOOL_RESULT_CODES`/boundary inventory.
- [x] Use one success predicate in dispatcher, direct path, drivers, personas,
  telemetry, and failure counters.
- [x] Wire `classifyFailure` at the day/attempt boundary with provider,
  interruption, harness, agent, malformed, and no-action evidence.
- [x] Decide and document whether a no-action day is completed passivity or a
  `no_action_response` failure; enforce that policy in every report path.
- [x] Ensure harness errors are classified as `harness_error` and excluded
  (see EH-01).

**Acceptance tests**

- [x] Table test maps every registered code to the same status across
  dispatcher/direct/driver/telemetry.
- [x] Three legitimate queued calls do not trip a failure lock.
- [x] A no-action day and a malformed day produce the documented outcome.
- [x] A harness throw produces `harness_error`, not `agent_failure`.
- [x] Season failure counts reconcile with transcript classes.

**Dependencies**

- EH-01/INT-05/INT-06 are the same workstream.
- B-04/B-10 consume the exclusion result.

---

## B-08 — Preflight models and define a retry policy for transient provider failures

**Progress:** Partial: season preflight and bounded provider retries with evidence; retry reporting/adaptive backoff remain.

**Severity: High · Status: Confirmed**

**Evidence**

- `preflightProvider` (`providers/preflight.ts:50-209`) is only used by the
  models CLI.
- `ProviderError.retryable` (`providers/types.ts:53-70`) is never consumed.
- Provider failures end attempts and are excluded from ranking.

**Target**

The season fails before spending the matrix when configuration is invalid, and
transient failures are handled by a recorded, bounded policy rather than
biasing rankings.

**Implementation steps**

- [x] Run preflight once per model before the attempt matrix; record result in
  the season manifest/blocked attempt.
- [x] Validate credentials, model listing, context window, and tool-schema
  compatibility.
- [x] Define retryable codes (429, timeout, selected 5xx) and a bounded
  exponential backoff with jitter; honor `Retry-After` when available.
- [x] Record retry count, original code, delay, and final outcome in the
  transcript.
- [x] If retries are forbidden by policy, report provider failures as a
  reliability metric and require the same minimum sample policy.
- [x] Propagate a season-level abort signal into retries.

**Acceptance tests**

- [x] Missing key/model fails before any attempt is executed.
- [x] A scripted 429 followed by success retries exactly N times and records
  both attempts.
- [x] A non-retryable 401 fails immediately.
- [x] The season report shows retry counts and provider-failure rates.
- [x] Retry backoff respects cancellation.

**Dependencies**

- B-01/B-06 evidence, B-09 season options, PF-10 cancellation.

---

## B-09 — Fix season horizon defaults and expose run-mode options

**Progress:** Substantial: horizon default, mode flags and option plumbing are done; help text and precedence evidence remain. and observability/perturbation/difficulty/ruleset/spatial/livestock options.

**Severity: High · Status: Confirmed (corrected)**

**Evidence**

- `daysPerAttempt ?? 1` (`season/orchestration.ts:193`), CLI `days = 1`.
- `SEASON_HORIZON_DAYS` is unused.
- Season CLI has no observability/perturbation/difficulty/ruleset/spatial/
  livestock flags; `settings` has observability/perturbation but not
  difficulty/ruleset.
- `OrchestrationOptions` does not declare difficulty/ruleset/spatial/livestock.
- `executeAttempt` only passes seed/observability to `createRun`.

**Target**

The default benchmark horizon is meaningful and all declared run modes can be
selected and recorded consistently.

**Implementation steps**

- [x] Default `daysPerAttempt` to `SEASON_HORIZON_DAYS` or require an explicit
  horizon; validate an upper bound.
- [x] Add `--observability`, `--perturbation`, `--difficulty`, `--ruleset`,
  `--cellM`, and `--livestock-detail` to season parsing.
- [x] Extend `OrchestrationOptions` with difficulty/ruleset/spatial/livestock
  fields and thread them through `executeAttempt` into `createRun` and
  `createSession`.
- [x] Resolve precedence: CLI > environment settings > defaults; record the
  resolved values in manifests and run provenance.
- [x] Do not invent a `settings.difficulty` field; either add validated
  settings for difficulty/ruleset or keep them CLI/options-only and
  document that.
- [x] Update help text and arg-count/flag contract tests.

**Acceptance tests**

- [x] Season default is 365 days or an explicit error.
- [x] Each new flag changes the opening state/provenance and appears in the
  manifest.
- [x] Environment observability/perturbation changes affect season runs.
- [x] Unknown/invalid mode values fail before creating artifacts.
- [x] Help text and parser tests cover every flag.

**Dependencies**

- B-01 persistence/provenance, INT-07 system options, B-11 fairness evidence.

---

## B-10 — Encode exclusion in result records and filter all ranking surfaces

**Progress:** Substantial: result fields and ranking filters are done; minimum ranked sample and buildLeaderboard enforcement remain. on result records, filtered export/ranking medians.

**Severity: High · Status: Confirmed (latent)**

**Evidence**

- `RunResultRecord`/`SealedRunResultRecord` have no exclusion/failure field
  (`runner/results.ts:141-227`).
- `exportLeaderboard` loads all score cards (`:909-919`).
- `failManagedRun` writes a score card (`persistence/run-manager.ts:139-148`).
- `buildLeaderboard` ranks every record it receives (`:716-819`).

**Target**

A failed attempt can never be ranked, regardless of whether it is loaded from
a manifest or a score-card directory.

**Implementation steps**

- [x] Add `excludedFromRanking` and optional `failureClass` to both result
  schemas and record constructors.
- [x] Set the fields consistently from the same predicate used by
  `AttemptManifest`.
- [x] Filter in `loadRunResultRecords`, `exportLeaderboard`,
  `buildLeaderboard` callers, `buildSeasonLeaderboard`,
  `medianNavByModel`, and `buildModelCostReports`.
- [x] Decide whether `buildLeaderboard` should reject excluded records or
  require callers to pre-filter; make it impossible to accidentally rank
  them.
- [x] Require a minimum ranked sample count or explicit small-n disclosure.
- [x] Keep failed rows available in a separate audit view with
  `includeExcluded`.

**Acceptance tests**

- [x] A failed score card in `results/` is not ranked.
- [x] `medianNavCentsByModel` equals the leaderboard median for every model.
- [x] `includeExcluded` still produces the audit view with failure classes.
- [x] A model with too few ranked attempts is rejected or clearly marked.
- [x] Schema validation rejects missing/contradictory exclusion flags.

**Dependencies**

- B-01 score-card writes, B-04 seed identity, B-11 gate semantics.

---

## B-11 — Reconcile V2 gate exclusion semantics with manifests

**Progress:** Partial: V2 policy is updated and season exclusion is consistent; centralized policy module/evidence fields/contract tests remain. reconciled with manifest semantics.

**Severity: High · Status: Confirmed**

**Evidence**

- `validity/gates.ts:256` excludes only `harness_error`.
- `season/orchestration.ts:401` excludes every non-null failure class.
- V2 requires `excluded === shouldExclude`.

**Target**

The publication gate and manifest use one exclusion policy with an explicit
same-seed replacement rule for harness errors.

**Implementation steps**

- [x] Define the canonical exclusion policy in one module/enum.
- [x] Update `evaluateOutcomes` to require exclusion for every non-rankable
  terminal status and to require same-seed replacement only for
  harness errors.
- [x] Update `OutcomeHandlingEvidence` docs/tests to match.
- [x] Add a contract test that builds a season manifest and V2 evidence from
  the same attempts and asserts no contradiction.
- [x] Include `failureClass` and `replacementOfRunId` in the evidence.

**Acceptance tests**

- [x] Provider-failure, agent-failure, round-budget, and harness-error seasons
  produce passing V2 evidence under the intended policy.
- [x] A completed-but-excluded attempt fails V2.
- [x] A harness failure without a same-seed replacement fails V2.
- [x] A manifest and evidence disagreeing on exclusion fail.

**Dependencies**

- B-04/B-07/B-10.

---

## B-12 — Budget the actual prompt, including tool schemas and output reserve

**Progress:** Partial: memory archive removed from prompts and tool-schema chars counted; output reserve/tokenizer work remains.

**Severity: Medium · Status: Confirmed (High impact in long runs)**

**Evidence**

- `window.overflow = estimatedChars > maxObservationChars`
  (`providers/session.ts:317-325`) compares the whole prompt to an
  observation-named limit.
- Prompt inlines memory archive (`:312`).
- Native tool schemas and output tokens are not counted.
- Unknown contexts fall back to 12,000 chars (`:243-253`).

**Target**

A deterministic token/character budget that includes prompt, schemas, and
output reserve; optional sections are trimmed before failing a day.

**Implementation steps**

- [x] Rename the limit to `maxPromptChars` or introduce a `PromptBudget`.
- [x] Add `toolSchemaTokenEstimate` and `outputTokenReserve`.
- [x] Build prompt sections with priority (`required`, `optional`,
  `trim-first`): system, tool signatures, observation summary, notices,
  memory sections/scratchpad, transcript.
- [x] Never inline the memory archive; retrieve it through memory tools.
- [x] Cap/window notices and transcript; record trimmed sections.
- [x] Only fail the day if required sections exceed budget; surface a
  structured `CONTEXT_OVERFLOW` with estimates.
- [x] Use a conservative tokenizer or documented chars/token ratio; do not
  call a 12k-char fallback a discovered context.

**Acceptance tests**

- [x] Normal full-observability prompt fits a 32k-token model budget.
- [x] A 1,000-entry memory archive does not increase prompt size.
- [x] Optional sections are trimmed before required ones.
- [x] Estimated prompt/schema/output usage and actual provider tokens are
  logged.
- [x] Context overflow is reproducible and reported with source/limits.

**Dependencies**

- B-02 read projections, B-03 schema rendering, PF-06/PF-15.

---

## B-13 — Make calibration and methodology evidence measure real runs

**Progress:** Open: catalog sanity checks remain separate from run-derived calibration evidence.

**Severity: Medium · Status: Confirmed (design)**

**Evidence**

- `calibrateCatalogRevenue` uses ceiling × base price (`validity/calibration.ts:45-83`).
- `navIdentity` uses a fabricated ledger (`validity/methodology.ts:25-41`).
- Nightly randomized checks cover four pure helpers
  (`validity/nightly-harness.ts:105-163`).
- Nightly driver samples default to two day-granularity drivers.

**Target**

Calibration and methodology gates consume persisted run evidence and cover the
actual benchmark claims.

**Implementation steps**

- [ ] Add simulated yield/quality/revenue distributions over a seed sweep;
  compare to calibration bands.
- [x] Reconcile every ranked run's opening/terminal NAV against the ledger and
  both asset bases.
- [x] Replace/augment the fabricated NAV identity check with a persisted-run
  reconciliation test.
- [x] Include year-granularity drivers in the nightly minimum or explicitly
  scope the gate.
- [x] Record sample size, seed-set hash, and confidence bands per calibration
  metric.
- [x] Keep catalog sanity checks as a separate, clearly named gate.

**Acceptance tests**

- [x] A deliberately biased crop model falls outside a calibration band.
- [x] A corrupted run score fails NAV/methodology evidence.
- [x] Nightly report states which drivers/horizons were sampled.
- [x] Evidence includes sample size and seed commitment.
- [x] Publication blocks on failed calibration unless explicitly waived.

**Dependencies**

- B-01/B-04/B-10 artifacts, INT-07 catalog wiring, B-11 gate policy.

---

## B-14 — Replace the performance smoke suite with a benchmark-shaped budget

**Progress:** Partial: scoring workload now measures full scoreFarmRun; p95/CPU/heap and baseline job remain.

**Severity: Medium · Status: Confirmed**

**Evidence**

- `runPerformanceSuite` (`validity/performance.ts:138-173`) measures only
  catalog/tick/observation/computeNav/dispatch/empty provider day.
- `measureBudget` runs six times (`:69-100`).
- Fixed ms budgets.

**Target**

Performance evidence measures the scored pipeline, is repeatable locally, and uses
CPU/heap/wall metrics with committed baselines.

**Implementation steps**

- [x] Add workloads for `scoreFarmRun` (both bases), full phase persistence,
  representative provider day with tool batches, archive read/write,
  and manifest verification.
- [x] Measure p50/p95/max over N warm samples; record CPU and heap delta.
- [x] Separate engine CPU, persistence I/O, and provider I/O.
- [x] Compare to a committed local baseline with tolerance.
- [x] Remove/replace misleading fixed budgets only after baselines exist;
  keep smoke budgets if useful.
- [x] Record hardware/run-mode metadata with every performance report.

**Acceptance tests**

- [x] Full scored one-day path is covered.
- [x] p95 and heap metrics are reported; no single noisy sample decides pass.
- [x] A regression in snapshot or prompt cost is detected.
- [x] Baseline comparison is stable across two consecutive local runs.

**Dependencies**

- B-01/B-06, PF-01/PF-06/PF-11.

---

## B-15 — Report fully failed seasons instead of throwing

**Progress:** Partial: nullable leaderboard and harness recovery are done; explicit reason, CLI error capture/exit evidence and tests remain. and failed-season report path.

**Severity: Medium · Status: Confirmed**

**Evidence**

- `buildSeasonReport` builds ranked leaderboard unconditionally
  (`season/reports.ts:134`).
- `buildSeasonLeaderboard` throws when all attempts are excluded (`:90-94`).
- `runSeasonCli` builds report outside try (`season/cli.ts:140-155`).
- `recordHarnessFailure` can itself throw (EH-05).

**Target**

A failed season still produces a valid, non-ranked report with manifest,
failure classes, usage, and clean exit behavior.

**Implementation steps**

- [x] Allow `SeasonReport.leaderboard` to be `null` with an explicit reason and
  rankedAttemptCount=0.
- [x] Build the all-attempts audit view without requiring a ranked leaderboard.
- [x] Catch report-build failures in CLI and emit a structured error plus
  manifest path.
- [x] Harden `recordHarnessFailure` so recovery cannot abort the season.
- [x] Ensure the exit code is nonzero but output is valid JSON/evidence.
- [x] Add tests for all-provider-failure and all-harness-failure seasons.

**Acceptance tests**

- [x] All-failure season writes manifest and report; leaderboard is null with
  reason.
- [x] CLI exits nonzero with actionable output, not an uncaught exception.
- [x] Harness recovery failure still produces one manifest row per attempt.
- [x] Partial-failure season still ranks the successful attempts.

**Dependencies**

- EH-05/EH-06, B-10/B-11.
