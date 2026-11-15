# Farming Benchmark System Improvements

This document evaluates the benchmark as a measurement instrument: the scoring path, horizon control, evidence collection, season execution, publication integrity, and ranking statistics. It intentionally forms conclusions from the code rather than from existing plans.

Severity legend: **High** changes scores, rankings, or retained evidence; **Medium** degrades reproducibility/fairness or affects supported configurations; **Low** improves clarity.

---

## Architecture in one page

```text
farmbench season
  └─ season/cli.ts
       ├─ commitSeasonSeedSet / planSeasonAttempts / commitEffectiveSeedSet
       └─ orchestrateSeason
            ├─ preflightModels (provider list/preflight)
            ├─ worker pool (bounded by global and per-provider caps)
            └─ executeAttempt
                 ├─ createRun (opening state)
                 ├─ createManagedRun (SQLite + nightly snapshots)
                 ├─ createSession (dispatcher + systems)
                 ├─ discoverObservationChars
                 ├─ runProviderDay × days
                 │    ├─ buildDayPrompt
                 │    ├─ provider.invoke
                 │    └─ invokeBatch → invokeToolCore → tool handlers/ticks
                 └─ scoreFarmRun → finishManagedRun/failManagedRun
                      └─ scoreRunAtStop (reads opening/latest snapshots)
```

Two scoring paths exist in this flow:

1. `executeAttemptInner` computes `scoreFarmRun(openingState, session.run.state, farmOutcome)` in memory (`season/orchestration.ts:848`).
2. `finishManagedRun`/`failManagedRun` call `finishRun`/`markRunFailed`, which call `store.scoreRunAtStop` (`persistence/run-manager.ts:171-199`; `persistence/run-store.ts:462-515`).

There is no reconciliation between the two. That is the root of several findings below.

---

## BI-01 — Opening snapshot retention can silently change every score

**Severity: High**

### Evidence

`openRunStore` accepts `snapshotRetention` (`persistence/run-store.ts:332-337`, `:365`) and `commitPhase` prunes after each snapshot (`:541-554`). `pruneSnapshots` keeps the newest `retention` rows (`:932-963`).

`scoreRunAtStop` then reads the **oldest remaining** snapshot as opening:

```ts
// persistence/run-store.ts:477-483
const openingState = readSnapshotImpl(db, runId, 'ASC');
const terminalState = readSnapshotImpl(db, runId, 'DESC');
if (openingState === null || terminalState === null) {
  throw new Error(`run ${runId} has no committed snapshots to score`);
}
const score = scoreFarmRun(openingState, terminalState, outcome);
```

The season path configures retention 730 with nightly snapshots:

```ts
// season/orchestration.ts:774-776
snapshotMode: 'nightly',
snapshotRetention: 730,
```

With one initial snapshot plus one Night snapshot per simulated day, a 731-day attempt already prunes the initial snapshot. The next score treats Night of day 1 as the opening state. `--days` supports up to 3,650 (`season/cli.ts:401-402`), so this is reachable through the documented CLI.

### Impact

- Opening NAV, profit, profitable flag, and rank can all change without any agent action.
- The result card (written by `finishManagedRun`) and the attempt manifest (scored in memory from `openingState`) can disagree for the same attempt.
- Long-horizon runs are the benchmark's stated purpose, so this is a first-order validity issue.

### Before / after

**Before**

```ts
const openingState = readSnapshotImpl(db, runId, 'ASC');
const terminalState = readSnapshotImpl(db, runId, 'DESC');
const score = scoreFarmRun(openingState, terminalState, outcome);
```

**After — persist the opening state once and never prune it**

```sql
-- migration
CREATE TABLE IF NOT EXISTS run_opening (
  run_id TEXT PRIMARY KEY,
  state_json TEXT NOT NULL,
  state_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (run_id) REFERENCES run_meta(run_id)
);
```

```ts
// createRun: write run_meta + opening state in one transaction
db.transaction(() => {
  insertMeta.run(...);
  insertOpening.run(meta.runId, stateJson, stateHash, createdAt);
  writeSnapshotImpl(db, meta.runId, state);
})();

// scoreRunAtStop: fail closed if the immutable opening is absent
const openingRow = readOpeningRow(db, runId);
if (openingRow === null) {
  throw new PersistedDataError(
    'MISSING_OPENING_STATE',
    `run ${runId} has no immutable opening state; refusing to score`,
  );
}
const openingState = parseAndVerify(openingRow);
```

For legacy stores, migration should backfill from the oldest snapshot **before** any further pruning and record a warning if the oldest snapshot is not tick 0. If the legacy opening is already gone, scoring must fail rather than guess.

### Stale terminal state on failure

`scoreRunAtStop` also derives the terminal state from the newest persisted snapshot (`persistence/run-store.ts:477-483`). `executeAttemptInner`'s catch path calls `failManagedRun` without first writing the in-memory terminal state (`season/orchestration.ts:983-1002`), so an interrupted attempt can be scored at the previous Night checkpoint rather than the actual stop point. The success path writes the terminal snapshot before `finishManagedRun` (`:934`), but the failure path does not.

Fix both directions:

- Before `failManagedRun`, write `session.run.state` (or the last committed state) as a terminal snapshot, with a flag identifying it as an interruption point.
- Make `scoreRunAtStop` accept an explicit terminal snapshot id/hash and fail if the newest snapshot does not match it, so a future caller cannot silently score stale evidence.

```ts
// in the failure path, while the session is still available
opened.store.writeSnapshot(attempt.runId, session.run.state);
await failManagedRun(options, opened, attempt.seasonId, outcome, provenance);
```

Add a test that fails after an intra-day tool call and asserts the scored terminal state equals the stop point, not the last Night snapshot.

### Additional consistency fix

Make the manifest and result card share one score object:

```ts
// executeAttemptInner
const manifestScore = scoreFarmRun(openingState, session.run.state, farmOutcome);
const persistedScore = opened.store.scoreRunAtStop(attempt.runId, farmOutcome);
if (canonicalStringify(manifestScore) !== canonicalStringify(persistedScore)) {
  throw new HarnessError('manifest and persisted score disagree');
}
```

This turns a silent ranking mismatch into a harness failure that is visible in the season report.

### Acceptance test

Create a run with `snapshotMode: 'nightly'`, `snapshotRetention: 730`, advance 1,095 days, and assert:

- `readOpeningState(runId)` equals the tick-0 state hash;
- `scoreRunAtStop` opening NAV equals the original opening NAV;
- manifest and card score canonical JSON are equal.

---

## BI-02 — Horizon accounting allows multi-day sleep to overrun the benchmark

**Severity: High**

### Evidence

`advanceSleepDays` advances the simulation one phase at a time until it has reached `wakeInDays` mornings (`runner/dispatcher.ts:753-837`). It is invoked from `invokeToolCore` when the agent calls `end_phase` with `wake_in_days > 1` (`:1331-1357`).

`runProviderDay` notices that the clock day changed and exits the phase loop (`providers/session.ts:1178-1198`). Its result does not expose how many simulated days elapsed.

`executeAttemptInner` then counts **calls to `runProviderDay`**, not simulated days:

```ts
// season/orchestration.ts:825-846
for (let day = 0; day < days; day += 1) {
  const result = await runProviderDay(session, adapter, dayOptions);
  ...
  outcome = result.outcome;
  failureClass = result.failureClass;
  if (outcome !== 'completed') break;
}
```

If the model sleeps 30 days in one `runProviderDay` call, the loop still runs up to `days` iterations. A requested 365-day attempt can simulate many more days. The manifest then reports:

```ts
// season/orchestration.ts:884-887
stewardship: buildStewardshipReport({
  opening: openingState,
  terminal: session.run.state,
  horizonDays: days,          // declared, not actual
  ...
})
```

Conduct uses actual absolute-day deltas (`runner/conduct.ts:312-324`), so reports disagree about the horizon.

### Impact

- A model can receive a longer horizon (more seasons, more price/weather cycles, more chance to recover) than a model that advances day-by-day.
- `horizonDays`, `transcriptRounds`, and per-day metrics are not comparable across models.
- A model that sleeps through bad days can end at a different point in the crop calendar while still being scored as a 365-day attempt.

### Before / after

**Before**

```ts
for (let day = 0; day < days; day += 1) {
  const result = await runProviderDay(session, adapter, dayOptions);
  ...
}
const score = scoreFarmRun(openingState, session.run.state, farmOutcome);
```

**After — drive by absolute simulated day and expose actual counts**

```ts
const startAbsoluteDay = absoluteDay(session.run.state); // yearIndex * 365 + day - 1
const targetAbsoluteDay = startAbsoluteDay + days;
let phasesCompleted = 0;
let providerDays = 0;

while (absoluteDay(session.run.state) < targetAbsoluteDay) {
  const remainingDays = targetAbsoluteDay - absoluteDay(session.run.state);
  const result = await runProviderDay(session, adapter, {
    ...dayOptions,
    maxDays: remainingDays, // dispatcher clamps sleep to the remaining horizon
  });
  providerDays += 1;
  phasesCompleted += result.phasesCompleted.length;
  ...
  if (result.outcome !== 'completed') break;
}

const simulatedDays = absoluteDay(session.run.state) - startAbsoluteDay;
const score = scoreFarmRun(openingState, session.run.state, farmOutcome);
```

Also:

- Clamp `wake_in_days` to the remaining horizon in `parseSleepRequest`/`advanceSleepDays` and return a `horizon_clamped` wake reason.
- Add `simulatedDays`, `providerDays`, `phasesCompleted`, `endDayCalls`, `sleepDays`, and `reflectionsSkipped` to `AttemptManifest` and `ProviderDayResult` (the latter already has some of the information but the attempt path does not aggregate it).
- Use actual `simulatedDays` for `StewardshipReport.horizonDays` and for per-day cost/latency metrics.
- For year-granularity drivers, `runLifecycleDriver` currently converts days to whole years (`runner/lifecycle-drivers.ts:567-590`) and reports `years * 365` days. Either honor the exact requested horizon or explicitly record `requestedDays` and `simulatedDays` as separate fields.

### Acceptance test

Run a scripted provider that calls `end_phase({ wake_in_days: 30 })` once per provider day with `days = 365`; assert the final absolute day is exactly 365 and that the manifest reports 365, not 10,950.

---

## BI-03 — Result cards and leaderboards discard benchmark evidence

**Severity: High**

### Evidence

`RunResultRecord` already has optional fields for `usage`, `conduct`, `stewardship`, `provenance`, and `provenanceFingerprint` (`runner/results.ts:221-250`, `:252-275`). The attempt manifest has full usage, conduct, stewardship, and model settings (`season/orchestration.ts:79-129`).

But both production result paths pass `undefined` for most of those fields:

```ts
// season/reports.ts:69-95
return manifests.map((manifest) =>
  createRunResultRecord(
    { seasonId: manifest.seasonId, runId: manifest.runId, provider: manifest.provider, modelKey: manifest.modelKey, ... },
    manifest.score,
    manifest.conduct,
    manifest.stewardship,
    undefined,                    // usage
    manifest.excludedFromRanking,
    manifest.failureClass ?? undefined,
  ),
);
```

```ts
// persistence/run-manager.ts:242-254
const record = createRunResultRecord(
  { ...run.identity, seasonId },
  score,
  undefined,                    // conduct
  undefined,                    // stewardship
  undefined,                    // usage
  flags.exclude === true ? true : undefined,
  flags.failureClass,
  flags.provenance,
);
```

Consequences:

- `buildLeaderboard`'s `summarizeRunUsage` (`runner/results.ts:851-873`) finds no measured runs, so the leaderboard omits token/cost/latency summaries.
- Per-run result cards omit conduct and stewardship even though the manifest has them.
- `manifestsToResultRecords` also omits provenance, so a report built from a manifest cannot reproduce the sealed card's provenance fingerprint.
- `reconcileManagedRunResult` (`persistence/run-manager.ts:202-225`) rebuilds a bare record with no usage/conduct/stewardship/provenance, so recovery produces a weaker artifact than the original.

### Before / after

**Before**

```ts
finishManagedRun(options, opened, seasonId, provenance);
```

**After — pass the complete attempt evidence through one typed publisher**

```ts
interface AttemptEvidence {
  readonly usage: RunUsage;
  readonly conduct?: ConductProfile;
  readonly stewardship?: StewardshipReport;
  readonly provenance?: ResultProvenance;
  readonly failureClass?: FailureClass;
  readonly excludedFromRanking?: boolean;
}

await finishManagedRun(options, opened, seasonId, evidence);
```

```ts
const record = createRunResultRecord(
  { ...run.identity, seasonId },
  score,
  evidence.conduct,
  evidence.stewardship,
  evidence.usage,
  evidence.excludedFromRanking,
  evidence.failureClass,
  evidence.provenance,
);
```

For manifest-to-card conversion:

```ts
const usage: RunUsage = {
  promptTokens: manifest.usage.promptTokens,
  completionTokens: manifest.usage.completionTokens,
  totalTokens: manifest.usage.totalTokens,
  ...(manifest.usage.costMicros === undefined ? {} : { costMicros: manifest.usage.costMicros }),
  wallClockMs: manifest.wallClockMs,
};
```

`createRunResultRecord` validates `totalTokens === promptTokens + completionTokens` (`runner/results.ts:447-455`). Normalize provider usage before building the record so a provider that returns only a total does not fail validation:

```ts
function normalizedUsage(usage: ProviderUsage): RunUsage {
  const total = usage.totalTokens > 0 ? usage.totalTokens : usage.promptTokens + usage.completionTokens;
  return { promptTokens: usage.promptTokens, completionTokens: usage.completionTokens, totalTokens: total };
}
```

(If `total !== prompt + completion`, record the discrepancy explicitly rather than discarding it; see BI-08.)

### Acceptance test

A completed season report and its `results/*/*/*.json` cards must both contain usage summaries, conduct, stewardship, and provenance fingerprints; `buildLeaderboard` must report the same token totals as `buildModelCostReports`.

---

## BI-04 — Provider evidence cannot explain malformed or truncated responses

**Severity: High**

### Evidence

`ProviderResponse` includes `text`, actual `model`, `finishReason`, `usage`, `latencyMs`, and tool calls (`providers/types.ts:30-41`). `TranscriptEntry` records only lengths, call names, argument hashes, usage, latency, and an error code (`providers/session.ts:79-113`). The parsed text is discarded after `parseToolCallsFromText` (`:1045-1061`).

`recordTurn` persists the transcript entry plus a bounded argument preview (`:663-704`), and `run-store.recordProviderTurn` stores that payload (`persistence/run-store.ts:714-743`). The archive therefore has:

- response character count,
- tool names,
- argument hashes and a 2,000-char preview,
- no raw response text,
- no `finishReason`,
- no actual model returned by the provider.

The provider-turn table also retains only the newest 5,000 rows (`persistence/run-store.ts:54`, `:733-742`).

### Impact

- A `finishReason: "length"` truncation is invisible; it looks like an empty or malformed response and is classified as agent/provider failure.
- A malformed JSON response cannot be inspected after the fact; the model's actual words are lost.
- Tool arguments are only partially retained, so an incorrect-but-valid call cannot be reproduced exactly.
- Long runs lose the oldest 5,000 turns, which are often the opening behavior that explains the final score.

### Recommended evidence schema

Add to `TranscriptEntry` (or a parallel `ProviderTurnEvidence`):

```ts
readonly responsePreview?: string;       // redacted, bounded (e.g. 4 KiB)
readonly responseTruncated?: boolean;
readonly finishReason?: string;
readonly actualModel?: string;
readonly provider?: string;
readonly toolCallArgs?: readonly { name: string; args: unknown }[]; // redacted; or canonical digest only
readonly requestStartedAtMs?: number;
readonly requestEndedAtMs?: number;
```

Persist the response preview and finish reason in `recordTurn`:

```ts
const turn = {
  ...entry,
  responsePreview: boundedRedactedText(text, 4_096),
  finishReason: response.finishReason,
  actualModel: response.model,
  provider: adapter.name,
  toolCallArgs: previewCalls(canonicalCalls), // redact secrets, bound each argument
};
```

Keep hashes for exact replay comparison; the preview is for diagnosis. Redact configured secrets and common token shapes with `redactProviderText`.

Make retention configurable per run (`providerTurnRetention`) and record the retention policy in the manifest. For publication runs, retain full turns for the whole attempt; use archive-level compression rather than silently dropping evidence.

### Acceptance test

A provider scripted to return `finishReason: "length"` and a truncated JSON payload must produce a transcript entry with `finishReason`, a bounded response preview, and a failure class that distinguishes truncation from an empty response. Export/import must preserve both.

---

## BI-05 — The leaderboard mixes holding and forced-liquidation NAV bases

**Severity: High**

### Evidence

`scoreFarmRun` always uses the holding basis for opening and chooses terminal basis by outcome:

```ts
// engine/scoring.ts:334-345
const opening = openingHolding;
const terminal =
  resolvedOutcome === 'completed' ? terminalHolding : terminalForced;
```

`RANKABLE_OUTCOMES` includes both `completed` and `bankrupt` (`runner/rankability.ts:8`). `buildLeaderboard` groups by model and sorts/medians `score.terminal.total` (`runner/results.ts:934-987`). It never reads `terminalBases` or a basis field.

Thus a completed run is ranked on a holding mark (no forced-sale haircuts), while a bankrupt run is ranked on a forced-liquidation mark (inventory 0.85, machinery 0.75, structures 0.5, land 0.9, etc. — `engine/scoring.ts:246-258`). The same terminal assets can produce different numbers depending on outcome classification.

### Impact

- A strategy that technically avoids the bankruptcy flag can outrank a strategy with identical assets that is classified bankrupt.
- Profit comparisons mix two valuation policies.
- The dual-basis fields (`openingBases`, `terminalBases`) are already carried in every score, but the leaderboard discards them.

### Before / after

**Before**

```ts
const sortedRuns = runs.slice().sort((left, right) =>
  left.score.terminal.total - right.score.terminal.total,
);
const medianValue = medianTerminalNavCents(sortedRuns.map((run) => run.score.terminal.total));
```

**After — choose one published basis and label it**

```ts
type LeaderboardBasis = 'holding' | 'forced';

function terminalNav(record: RunResultRecord, basis: LeaderboardBasis): number {
  const dual = record.score.terminalBases;
  if (dual === undefined) throw new TypeError('score is missing dual-basis NAV');
  return basis === 'holding' ? dual.holding.total : dual.forced.total;
}

// Publish two boards, or set basis: 'forced' for the primary ranking.
const sortedRuns = runs.slice().sort((left, right) =>
  terminalNav(left, basis) - terminalNav(right, basis),
);
```

Add `basis` to every leaderboard entry and season report. Keep the existing headline `terminal.total` for backward compatibility, but do not present it as comparable across outcomes without the label. A conservative default is `forced` for all ranked runs, because it is the liquidation value actually available if the run stops.

### Acceptance test

Construct two runs with identical terminal assets, one `completed` and one `bankrupt`; assert the forced-basis leaderboard gives them the same terminal value and the holding-basis board explicitly reports a different basis. Assert mixed-basis boards are rejected.

---

## BI-06 — Season execution is not crash-safe or abort-safe

**Severity: High**

### Evidence

`orchestrateSeason` runs workers and collects outcomes in an in-memory array (`season/orchestration.ts:404-412`, `:413-465`). The season manifest is written only after all workers finish (`:519-527`).

On abort:

```ts
// season/orchestration.ts:413-425
const worker = async (): Promise<void> => {
  while (true) {
    const index = nextIndex;
    nextIndex += 1;
    const attempt = ordered[index];
    if (attempt === undefined) return;
    if (seasonAborted()) return;
    ...
    const release = await acquireProvider(adapter.name);
    if (release === null) return;
```

Returning here does not push an outcome for the current or remaining attempts. `live` still contains them as `declared` (`:403`, `:499`), but no manifest entry records that they were interrupted. If every worker aborts before producing an outcome, `writeSeasonManifest` is called with an empty list, and `buildSeasonReport` later throws `Cannot build a season report without attempts` (`season/reports.ts:128-130`).

A process crash after several completed attempts leaves per-run SQLite stores, result cards, and archives on disk, but no season manifest. There is no production resume/close command that reconstructs it from those artifacts.

### Recommended design: append-only progress + final seal

Write an atomic per-attempt progress record as soon as the attempt outcome is known (or as soon as it is declared, so unstarted attempts are also represented):

```text
seasons/~<id>/
  manifest.json          # final sealed bundle (existing artifact)
  progress.jsonl         # append-only attempt events (new)
  attempts/<runId>.json  # optional per-attempt manifest snapshot
```

```ts
await appendJsonLineAtomic(progressPath, {
  schemaVersion: 1,
  runId: attempt.runId,
  status: 'declared' | 'started' | 'completed' | 'failed' | 'interrupted',
  failureClass: failure ?? undefined,
  archivePath: archivePath ?? undefined,
  at: new Date().toISOString(),
});
```

On restart:

- Replay `progress.jsonl` to recover completed/failed attempts.
- Skip attempts with a valid archive and result card; verify hashes before skipping.
- Mark in-progress attempts `interrupted` with the last known evidence; do not re-run them unless an operator requests a same-seed replacement.
- Write the final manifest from the reconciled attempt set and seal it.

On abort, record every unstarted attempt as `interrupted` (or `not_started`) with a reason. A partial season is still evidence; silently missing rows are not.

### Before / after

**Before**

```ts
await Promise.all(workers);
const manifests = [];
for (const outcome of outcomes) { ... }
const manifestPath = await writeSeasonManifest(dataDir, seasonId, manifests);
```

**After**

```ts
await Promise.all(workers);
// Record unfinished attempts explicitly before sealing.
for (const attempt of live) {
  if (attempt.status === 'declared') {
    await appendProgress({ runId: attempt.runId, status: 'interrupted', reason: 'season_aborted' });
  }
}
const manifests = await reconcileManifestsFromProgress(progressPath, live);
const manifestPath = await writeSeasonManifest(dataDir, seasonId, manifests);
```

Keep the existing final manifest format for consumers; `progress.jsonl` is an internal recovery artifact.

### Acceptance test

Start a season with six attempts and concurrency two; abort after two attempts complete. Restart with the progress log. Assert the final manifest contains two completed and four interrupted attempts, and that all six have explicit evidence. Then corrupt one completed archive and assert resume fails closed rather than silently re-running it.

---

## BI-07 — Harness-failure manifests lose provider identity and opening state

**Severity: High**

### Evidence

When an attempt throws, `recordHarnessFailure` creates a fresh run with only the seed and catalog:

```ts
// season/orchestration.ts:217-258
const run = await createRun({ seed: attempt.seed, catalog });
const score = scoreFarmRun(run.state, run.state, 'agent_failure');
const core = {
  ...
  provider: 'harness',
  modelKey: attempt.modelKey,
  ...
  openingNavCents: score.opening.total,
  stateHash: stateHash(run.state),
  ...
};
```

This ignores the attempt's actual `difficulty`, `rulesetId`, `spatial`, `livestockDetail`, observability, and opening inspection probability. A stress-tier attempt that crashes is recorded with standard-tier opening NAV. The real provider name is replaced by `harness`, so the all-attempts leaderboard cannot group the failure with the model's other attempts.

`fallbackHarnessManifest` (`:261-323`) goes further: zero NAV, `stateHash: 'unavailable:harness-recovery'`, and zero usage, with no structured evidence field beyond a message string.

### Recommended fix

1. Pass the adapter name into the failure path. The worker already has `adapter` in scope (`:420-444`); include `adapter.name` in the outcome error record:

```ts
outcomes.push({ attempt, error, provider: adapter.name });
```

2. Use the attempt's actual run config:

```ts
const run = await createRun({
  seed: attempt.seed,
  catalog,
  ...(options.difficulty === undefined ? {} : { difficulty: options.difficulty }),
  ...(options.rulesetId === undefined ? {} : { rulesetId: options.rulesetId }),
  ...(options.spatial === undefined ? {} : { spatial: options.spatial }),
  ...(options.livestockDetail === undefined ? {} : { livestockDetail: options.livestockDetail }),
});
```

3. Prefer the persisted opening snapshot if the managed run was created:

```ts
const opening = opened?.store.readOpeningState(attempt.runId) ?? run.state;
const openingSource = opened === undefined ? 'recreated' : 'persisted';
```

4. Keep `provider` as the real provider and add `failureSource: 'harness'`, `harnessError`, and `openingSource` fields. Do not overload `provider` with a synthetic value.

5. For the fallback, preserve the attempt identity and use explicit `evidenceQuality: 'unavailable'` rather than inventing a zero score that looks real.

### Acceptance test

A harness error on a `difficulty: 'stress'`, `rulesetId: 'realism_v1'` attempt must produce a manifest with `provider` equal to the adapter name, opening NAV equal to the stress-tier opening, and explicit harness evidence. It must be excluded from ranked results but visible in the audit board.

---

## BI-08 — Measurement definitions are inconsistent and incomplete

**Severity: High**

### Evidence

- `AttemptManifest.latencyMs` is the sum of adapter-reported per-call latencies (`season/orchestration.ts:840-842`). It excludes tool execution, engine ticks, persistence, prompt construction, and context discovery.
- `transcriptRounds` is actually the number of transcript entries (`:873`). Retries and failure entries are included; a batch of 12 tool calls is one entry.
- OpenRouter and Ollama report latency using `Date.now()` (`providers/openrouter.ts:98`, `:147`; `providers/ollama.ts:69`, `:123`), while the session measures failed attempts with `performance.now()` (`providers/session.ts:901`, `:967-969`). `Date.now` is not monotonic and can jump with NTP.
- `ProviderResponse.finishReason` is never aggregated. A `length` finish means the model was cut off, but the manifest has no count.
- `usage.costMicros` is optional in `RunUsageSchema` (`runner/results.ts:143-152`) but no production adapter populates it. The season report estimates cost only from an operator-supplied `priceCentsPerToken`.
- `splitUsage` (`providers/types.ts:245-266`) can return a total that differs from prompt + completion; `RunResultRecord` validation rejects that only if a result card is built with the usage object, which BI-03 currently avoids.
- Failed provider calls report zero usage (`providers/session.ts:995-1019`; `ProviderError` has no usage field), even when the provider may have consumed tokens before timing out or returning a truncated response. Cost and token totals therefore undercount failed work. Add optional usage to the error path or record a separate `estimatedUsage`/`usageUnavailable` flag.
- `attemptContentHash` hashes the whole attempt core (`season/manifests.ts:31-39`), and that core includes `latencyMs`, `usage`, `transcriptRounds`, and archive timing fields (`season/orchestration.ts:852-916`). A rerun with identical scored behavior but different timing therefore gets a different content hash. If the hash is intended as a score/content binding, split it into `scoreContentHash` (deterministic score inputs) and `evidenceContentHash` (timing/usage/archive evidence).

### Recommended metric contract

```ts
interface AttemptMetrics {
  readonly providerRounds: number;        // distinct (day, phase, round)
  readonly transcriptEntries: number;     // every response/failure record
  readonly providerRequests: number;      // includes retries
  readonly providerRetries: number;
  readonly providerLatencyMs: number;     // sum of adapter-reported latency
  readonly wallClockMs: number;           // monotonic attempt duration
  readonly promptBuildMs: number;
  readonly toolExecutionMs: number;
  readonly engineTickMs: number;
  readonly persistenceMs: number;
  readonly promptTokens: number;
  readonly completionTokens: number;
  readonly totalTokens: number;
  readonly costMicros?: number;
  readonly finishReasons: Readonly<Record<string, number>>;
  readonly contextOverflows: number;
  readonly simulatedDays: number;
  readonly phasesCompleted: number;
}
```

Implementation notes:

- Use `performance.now()` for all durations that feed reports; `Date.now()` only for human timestamps.
- Time each phase: prompt construction, provider call, tool batch, phase commit. Add the timings to `ProviderDayResult` and aggregate into `AttemptManifest`.
- Normalize usage once at the adapter boundary and record mismatches explicitly:

```ts
const declaredTotal = usage.totalTokens;
const summed = usage.promptTokens + usage.completionTokens;
if (declaredTotal > 0 && declaredTotal !== summed) {
  recordWarning({ kind: 'usage_total_mismatch', declaredTotal, summed });
}
const totalTokens = declaredTotal > 0 ? declaredTotal : summed;
```

- Record finish reasons as a histogram, not just a failure code. A `length` finish should be a distinct `FailureClass`/warning even if the response still parses.

---

## BI-09 — Preflight is duplicated, strict in the wrong place, and can hang

**Severity: High**

### Evidence

Three preflight implementations exist:

1. `providers/preflight.ts:50-209` — full preflight with a probe prompt, tool compatibility checks, secret redaction, context metadata.
2. `season/cli.ts:119-135` — CLI preflight for OpenRouter/Ollama, calls `adapter.preflight()`.
3. `season/orchestration.ts:543-606` — `preflightModels`, calls `adapter.preflight()` and `adapter.listModels()`.

The public `preflightProvider` has no production caller. The CLI preflight and the orchestration preflight both run, and for Ollama each may call `listModels` in addition to `preflight`, which itself calls `list`. That is up to three network calls per model before the first attempt.

Preflight is also fail-closed for the entire matrix:

```ts
// season/orchestration.ts:395-402
const failedPreflight = Object.values(preflight).filter((entry) => !entry.ok);
if (failedPreflight.length > 0) {
  throw new Error(`Provider preflight failed before any attempt: ...`);
}
```

`preflightModels` treats a model-listing failure as a fatal error (`:586-590`), even when the adapter's invocation path would work. `ProviderAdapter.listModels`/`preflight` have no timeout or `AbortSignal` parameter (`providers/types.ts:225-231`), so a hung endpoint can stall the season before any evidence is written.

### Recommended flow

```text
season CLI
  └─ preflightProvider once per (provider, model), bounded by timeout + abort
       ├─ adapter.preflight()
       ├─ adapter.listModels()   (one call, cached)
       ├─ optional probe request (only when --probe is set; never for scored tokens)
       └─ returns ProviderPreflightResult with metadata + warnings

orchestrateSeason
  └─ consumes the cached preflight map; does not repeat network calls
       ├─ model-specific failure -> mark model's attempts unrankable/needs_operator
       └─ unless --fail-fast, continue other models and write evidence
```

Add cancellation to the adapter contract:

```ts
interface ProviderAdapter {
  readonly name: string;
  invoke(request: ProviderRequest): Promise<ProviderResponse>;
  listModels?(options?: { readonly signal?: AbortSignal; readonly timeoutMs?: number }): Promise<readonly ProviderModel[]>;
  preflight?(options?: { readonly signal?: AbortSignal; readonly timeoutMs?: number }): Promise<ProviderPreflight>;
}
```

Use `withProviderTimeout` for preflight too. Record preflight outcomes in the season report even when they fail; a provider failure before the first attempt is benchmark evidence, not an exception that erases the season.

---

## BI-10 — Ranking statistics are median-only and do not enforce comparability

**Severity: Medium**

### Evidence

- `buildLeaderboard` groups only by `provider` + `modelKey` and `seasonId` (`runner/results.ts:911-927`). It does not verify that all runs share:
  - horizon (`provenance.horizonDays`),
  - ruleset, difficulty, observability, perturbation, stance,
  - catalog/scoring hashes,
  - model settings (max tokens, temperature),
  - run count per seed.
- Models can contribute different run counts; medians are compared directly (`:989-1000`). The small-sample flag is only a count < 5 (`runner/rankability.ts:4-5`, `:41-43`).
- Even-count medians are rounded means and may not equal any run; the representative `medianRun` is chosen as the closest run (`runner/results.ts:944-955`). That is documented, but there is no rank uncertainty interval.
- Season attempts share committed seeds across models (`season/manager.ts:76-111`), which is excellent. However, the ranking ignores the pairing; it does not compute per-seed paired differences against a baseline or between models.
- `buildSeasonReport`'s `allAttemptsLeaderboard` includes excluded/failed attempts and ranks them (`season/reports.ts:159-164`), which is useful for audit but must not be confused with the publication board. The field name does not carry a `rankable` marker per row.
- Season seeds are reproducible only when an operator supplies them. With the default `seedMode: 'random'` (`settings.ts:146-148`), `runSeasonCli` calls `resolveSeed(settings, 'season-seed')` (`season/cli.ts:137-145`), so two no-argument seasons start from different worlds. The committed seed is recorded, but the comparison is not repeatable unless the operator reads the manifest. For a published benchmark, require an explicit `--seed`/`--seeds` or a fixed seed mode; do not let a scored season silently use a fresh random seed.

### Recommended additions

1. **Comparability gate:** before ranking, compute a provenance key and reject mixed boards:

```ts
const provenanceKey = (record: RunResultRecord): string =>
  canonicalStringify({
    horizonDays: record.provenance?.horizonDays,
    rulesetId: record.provenance?.rulesetId,
    difficulty: record.provenance?.difficulty,
    observability: record.provenance?.observability,
    perturbation: record.provenance?.perturbation,
    stance: record.provenance?.stance,
    scoringHash: record.provenance?.scoringHash,
    catalogHash: record.provenance?.catalogHash,
    modelSettingsJson: record.provenance?.modelSettingsJson,
  });

const keys = new Set(records.map(provenanceKey));
if (keys.size > 1) {
  throw new TypeError('Leaderboard records do not share a comparable provenance');
}
```

For legacy/unsealed records, require an explicit `allowMixed: true` audit mode with a visible warning. Do not silently rank incomparable runs.

2. **Paired-seed statistics:** group runs by `baseSeed` and compute paired deltas. Report:

```ts
interface ModelComparison {
  readonly modelKey: string;
  readonly baselineModelKey: string;
  readonly pairedSeeds: number;
  readonly medianDeltaCents: number;
  readonly deltaConfidence95: readonly [number, number];
  readonly winRatePct: number;
}
```

Use a bootstrap over seed pairs rather than assuming normality. This is the right statistic for a small number of long, shared-seed episodes.

3. **Rank uncertainty:** report a bootstrap confidence interval for each model median and a stability score (e.g. share of resamples where the model stays in the top k). Do not present a rank as exact when the interval overlaps.

4. **Small-n policy:** keep `MIN_RANKED_ATTEMPTS`, but also report the number of paired seeds and the effective independent sample. A model with five runs on five seeds is stronger evidence than five runs on one seed.

5. **Audit board:** add `rankable: boolean` to each leaderboard run summary and sort the audit board by runId rather than rank. Preserve the current `allAttemptsLeaderboard` for compatibility; add a clearer `auditEntries` field.

---

## BI-11 — Publication integrity is weaker than the code suggests

**Severity: Medium**

### Evidence

- `readSeasonManifest` defaults to permitting an unsealed manifest:

```ts
// season/manifests.ts:211-221
if (parsed.archiveSeal !== undefined && sealManifestContentHashes(...) !== parsed.archiveSeal) {
  throw new TypeError('Invalid season manifest: archive seal mismatch');
}
if (parsed.archiveSeal === undefined && options.allowUnsealed === false) {
  throw new TypeError('Invalid season manifest: publication requires an archive seal');
}
```

`allowUnsealed` is undefined by default, so unsealed manifests pass. The `leaderboard` command calls `readSeasonManifest(settings.dataDir, seasonId)` without options (`cli/commands/leaderboard.ts:29-32`), so a publication board can be built from an unsealed manifest.

- The manifest's `archiveSeal` is a hash over `contentHash` values, not a hash over archive files. `sealSeasonArchives` (which binds archive content hashes) exists in `season/manager.ts:305-326` but has no production caller. `readSeasonManifest` only checks that `archivePath` exists (`:194-203`); it does not verify the archive root hash.
- `buildResultProvenance` hardcodes `scoringHash: canonicalHash('farmbench-scoring-v1')` (`season/orchestration.ts:654`). Changing `FORCED_LIQUIDATION_HAIRCUTS`, NAV components, or score outcome rules does not automatically change the published scoring hash.
- `compareRunResultRecords` compares only a fixed field list and omits `runNumber`, `baseSeed`, `excludedFromRanking`, `failureClass`, `provenanceFingerprint`, and schema version (`runner/results.ts:654-665`). A candidate can differ in ranking eligibility without being reported as different.
- `verifyRunArchive` calls `buildRunArchive`, which calls `checkpointSqlite` (`persistence/archive.ts:116-119`, `:89-108`). A nominal read-only verification can write `PRAGMA wal_checkpoint(TRUNCATE)` to the database. If the file is read-only, verification may fail for an operational reason rather than a hash mismatch.

### Recommended fixes

1. Make sealed publication the default:

```ts
export async function readSeasonManifest(
  dataDir: string,
  seasonId: string,
  options: { readonly allowUnsealed: boolean }, // required, no default
): Promise<SeasonManifestBundle>
```

Callers that need diagnostics must opt in explicitly. The leaderboard/report commands pass `allowUnsealed: false`.

2. Verify archive content when reading a publication manifest:

```ts
if (attempt.archivePath !== undefined) {
  const ok = await verifyRunArchiveManifest(attempt.archivePath, attempt.runId);
  if (!ok) throw new TypeError(`Invalid season manifest: archive failed verification for ${attempt.runId}`);
}
```

`readSeasonManifest` is currently synchronous for filesystem access but already asynchronous, so this fits. Do it after the content-hash loop and deduplicate work with a cache keyed by archive path.

3. Derive `scoringHash` from a versioned scoring policy module:

```ts
export const SCORING_POLICY_VERSION = 'farmbench-scoring-v2';
export const SCORING_POLICY_HASH = canonicalHash({
  version: SCORING_POLICY_VERSION,
  haircuts: FORCED_LIQUIDATION_HAIRCUTS,
  components: NAV_COMPONENT_IDS,
  outcomeBasis: OUTCOME_BASIS,
});
```

Bump the version on any comparability break. Add a golden test asserting the hash changes when a haircut changes.

4. Extend `compareRunResultRecords` to include all ranking-relevant fields; keep the current subset as `compareRunResultScores` if a caller needs only score comparison.

5. Separate archive verification from archive creation:

```ts
interface ArchiveBuildOptions {
  readonly checkpointWal: boolean; // true for export/archive, false for verify
}
```

For verification, open the store read-only and hash a consistent snapshot (copy the DB or use SQLite backup) rather than mutating the original.

---

## BI-12 — Prompt/context budget handling can penalize the wrong party

**Severity: High**

### Evidence

`discoverObservationChars` estimates the context window as `contextTokens * 4` characters (`providers/session.ts:268-320`). There is no tokenizer. `buildDayPrompt` subtracts only tool-schema characters and an output reserve derived from `maxTokens` (`:411-419`), and trims only notices/alerts/transcript once (`:420-451`). If the prompt still overflows, `runProviderDay` records `CONTEXT_OVERFLOW` and returns:

```ts
// providers/session.ts:793-839
if (window.overflow) {
  ...
  return result('provider_failure', 'provider_failure');
}
```

`seasonFailureClass` maps that outcome to `provider_failure` (`season/orchestration.ts:197-210`), excluding the attempt from ranking. But the cause is the harness's prompt construction and character-to-token approximation, not necessarily a provider outage.

Additional amplification:

- `buildDayPrompt` includes memory JSON, a `Today transcript` JSON array, and an observation body that itself contains an `activity.transcript` when the session transcript is passed (`providers/session.ts:387-408`). The same current-day interactions can appear twice.
- Tool schemas are counted only when `discovered.source` is not `default`/`fallback:list-error` (`providers/session.ts:756-761`). If listing failed, the prompt budget ignores native tool schema size even though the provider request still includes `tools`.
- If `maxTokens` is undefined, the output reserve is zero, leaving no room for completion.

### Recommended fix

1. Classify overflow as a harness/interface failure, not a provider failure:

```ts
export type FailureClass =
  | 'no_action_response'
  | 'provider_failure'
  | 'interrupted'
  | 'agent_failure'
  | 'round_budget'
  | 'harness_error'
  | 'context_overflow';
```

Map `context_overflow` to `harness_error` for ranking/exclusion, and record it as an attempt-level warning so the season report can show how many attempts failed for this reason.

2. Add a deterministic trim ladder and record what was trimmed:

```ts
const TRIM_ORDER = ['toolSignatures', 'yesterday', 'notices', 'alerts', 'transcript', 'memory'] as const;

function fitPrompt(base: Observation, budget: PromptBudget): RenderedPrompt {
  let current = base;
  const trimmed: string[] = [];
  for (const section of TRIM_ORDER) {
    if (estimate(current) <= budget.maxPromptChars) break;
    current = trimSection(current, section);
    trimmed.push(section);
  }
  if (estimate(current) > budget.maxPromptChars) {
    return { overflow: true, trimmed, prompt: render(current) };
  }
  return { overflow: false, trimmed, prompt: render(current) };
}
```

The exact sections are a policy decision; the invariant is that trimming is deterministic, ordered, and recorded.

3. Use a conservative chars-per-token factor (e.g. 3.5 for JSON-heavy prompts) and subtract tool schema tokens explicitly. Do not disable schema accounting on a list failure; use a conservative upper bound.

4. Remove duplicate transcript representation from the prompt. Keep one canonical view (either the observation's `activity.transcript` or the scaffold's `Today transcript`) and reference it by count if both are needed.

5. Add a test with a model whose advertised context is just below the prompt size; assert a `context_overflow` evidence entry and no silent provider-failure classification.

---

## Suggested target architecture

```text
BenchmarkAttempt
  ├─ AttemptConfig             (all run modes in one value object)
  ├─ AttemptClock              (absolute-day horizon authority)
  ├─ AttemptEvidenceStore      (incremental progress + provider turns + archives)
  ├─ ProviderSession           (prompt, call, retry, rate limit, metrics)
  ├─ ToolSession               (dispatcher + engine, one execution path)
  └─ ScoringPolicy             (single basis decision + settlement policy)
             │
             ▼
  AttemptRecord (score + metrics + conduct + stewardship + provenance)
             │
             ▼
  SeasonManifest (append-only compatible, sealed, resumable)
             │
             ▼
  Leaderboard (comparability gate + paired-seed statistics + basis label)
```

The key architectural change is **one authoritative attempt record**. Today the manifest and the result card are independently constructed; they should be projections of the same validated record. That eliminates BI-01/BI-03/BI-07 class bugs and makes the season resume path straightforward.

---

## Prioritized benchmark roadmap

| Priority | Change | Effort | Expected benefit |
|---|---|---|---|
| P0 | Immutable opening state + shared score reconciliation | 1–2 days | Eliminates silent scoring corruption on long runs |
| P0 | Absolute-day horizon + sleep clamping + actual-day metrics | 1–2 days | Makes long-horizon comparisons fair |
| P0 | Fix grid batch rollback + wire grid snapshot/restore | 2–4 days | Makes realism replay possible and prevents crashes |
| P0 | Single NAV basis (or dual boards) in leaderboard | 1 day | Makes ranked totals comparable |
| P1 | Full attempt evidence on cards/manifests/leaderboards | 2–3 days | Restores token/cost/conduct/stewardship reporting |
| P1 | Response preview + finishReason + actual model in provider turns | 1–2 days | Enables failure analysis and truncation detection |
| P1 | Incremental season progress + interrupt recording | 2–4 days | Makes long seasons crash-safe |
| P1 | Harness failure identity/opening-state fix | 1 day | Preserves valid audit evidence |
| P2 | Unified preflight with timeout/abort | 1–2 days | Removes duplicate calls and hangs |
| P2 | Rate limiter + jittered retries | 2–3 days | Reduces provider failures/stampedes |
| P2 | Observation/NAV caching and bounded reflection tracker | 2–4 days | Improves long-run throughput and memory |
| P3 | Paired-seed statistics + rank intervals | 3–5 days | Makes model comparisons defensible |
| P3 | Split large modules and deduplicate helpers | 1–2 weeks | Reduces future defect rate; no direct score change |

All items preserve existing functionality. None require a GitHub Actions workflow; the tests can run under the existing `bun test`/`bun run check` commands.
