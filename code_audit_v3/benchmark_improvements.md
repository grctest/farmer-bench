# Benchmark System Improvements

This document evaluates the benchmark as a measurement instrument: execution
flow, persistence, data collection, scoring aggregation, reproducibility, and
publication evidence. Findings are independent of any existing todo/plan
documents.

## Current execution flow (as implemented)

```
farmbench season
  └─ runSeasonCli
      ├─ commitSeasonSeedSet + planSeasonAttempts
      ├─ orchestrateSeason
      │   ├─ worker pool (bounded parallelism)
      │   ├─ executeAttempt
      │   │   ├─ createRun({ seed })                # no catalog passed
      │   │   ├─ createSession(run, ..., no persistence)
      │   │   ├─ runProviderDay × days              # provider loop
      │   │   ├─ scoreFarmRun
      │   │   └─ AttemptManifest (in memory)
      │   └─ writeSeasonManifest                     # seed-bearing manifest
      └─ buildSeasonReport + writeSeasonReport       # no score cards/archives
```

Two facts dominate every other benchmark concern:

1. There is no production caller that supplies `SessionPersistence`
   (`runner/dispatcher.ts:122-129`). The managed-run functions
   (`createManagedRun`, `finishManagedRun`, `failManagedRun`) in
   `persistence/run-manager.ts:47-148` are exported but unused.
2. `season` writes only a manifest and a report. It does not write per-run
   `run.sqlite`, score cards under `results/`, archive manifests, or provider
   transcripts. The CLI commands that read those artifacts therefore cannot
   operate on a normal season.

## B-01 — Season execution is disconnected from run persistence and archives

**Severity: High**

`executeAttempt` creates a run and session entirely in memory:

```ts
// season/orchestration.ts:334-348
const run = await createRun({ seed: attempt.seed, ... });
const session = createSession(run, undefined, undefined, {
  inspectionProbability,
  ...
});
```

The third argument is the persistence slot; it is always `undefined` in
production. Consequences:

- no phase snapshots, no day logs, no transcript rows, no inference request
  evidence, no run score, no replay/timeline data;
- `archive-run`, `export-run`, `verify-run`, `replay`, `report`, and
  `timeline` have no normal-path run directory to read;
- `leaderboard` reads `results/` score cards (`cli/commands/leaderboard.ts:14`),
  but `season` never writes them;
- `verify-bundle` and archive evidence gates can only pass on separately
  constructed artifacts.

**Before:**

```ts
const session = createSession(run, undefined, undefined, {
  inspectionProbability,
  ...(options.observability === undefined ? {} : { observability: options.observability }),
});
// ... run days, score in memory, write manifest only
```

**After (target shape):**

```ts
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
  const session = createSession(
    run,
    undefined,
    { runId: attempt.runId, store: opened.store },
    sessionOptions,
  );

  for (let day = 0; day < days; day += 1) {
    const result = await runProviderDay(session, adapter, dayOptions);
    // ... accumulate usage and stop on failure
  }

  const record = await finishManagedRun(
    { dataDir: options.dataDir },
    opened,
    attempt.seasonId,
  ); // must close the store and release the lock in a finally block
  await writeRunManifest(opened.directory, attempt.runId, session.run.state, run.catalogHash);
  await writeRunArchiveManifest(opened.directory, attempt.runId);
  return { attempt, manifest: { ...core, contentHash: attemptContentHash(core) } };
} finally {
  await opened.lock.release();
  opened.store.close();
}
```

`finishManagedRun` and `failManagedRun` should own close/release semantics (or
return a disposable `OpenedRun` with an explicit `close()` method) so no caller
can leak a SQLite handle or writer lock.

## B-02 — Observability is bypassed by most read tools and by dry-run

**Severity: High**

`applyObservability` is only invoked in two places:

- when building the provider prompt (`providers/session.ts:276-286`);
- when the dispatcher post-processes `get_observation`
  (`runner/dispatcher.ts:960-979`).

Every other tool result is returned unchanged:

```ts
// runner/dispatcher.ts:960-979
function observationWithSessionContext(session, name, data) {
  if (name !== 'get_observation') return data;
  // ... apply transcript + applyObservability
}
```

There are 91 `get_*` tools registered. Examples and what they expose:

- `get_fields` returns raw `soilWaterMm`, `soilTemperatureC`, `gddAccrued`;
- `get_inventory` returns raw lots and values;
- `get_notices` returns every notice;
- `get_financial_report` returns the full ledger-derived report;
- `get_weather_forecast` and other reports return untransformed values.

Therefore a `noisy`, `delayed`, or `missing` run can recover full-fidelity
information simply by calling a different read tool. This invalidates the
observability robustness mode as a benchmark condition.

The dry-run wrapper compounds the leak. `invokeDryRun` returns the entire
cloned state:

```ts
// tools/dry-run.ts:29-40
const previewState = structuredClone(state);
const result = tool.invoke(previewState, previewArgs, context);
const preview = {
  dryRun: true,
  tool: tool.name,
  code: result.code,
  data: result.data,
  stateChanged: JSON.stringify(state) !== JSON.stringify(result.state),
  previewState: result.state, // full farm state returned to the agent
};
return { state, code: result.code, data: preview };
```

**Before (bypass):**

```ts
invoke('get_inventory')        // full precision, no noise/delay/missing
invoke('get_financial_report') // full precision
invoke('sell_machine', { machineId, dry_run: true }) // full previewState
```

**After (single projection):**

```ts
const READ_DOMAINS = new Set(['observe', 'observability', 'info', 'finance', 'markets']);

function projectToolData(session: ToolSession, tool: ToolDefinition, data: unknown) {
  if (!READ_DOMAINS.has(tool.domain)) return data;
  const projection = observationViewFor(tool, data, session.run.state);
  return applyObservability(projection, {
    level: session.observability,
    seed: session.run.seed,
  });
}

// dry-run: return a bounded diff/preview handle, never the raw state
return {
  state,
  code: result.code,
  data: {
    dryRun: true,
    tool: tool.name,
    code: result.code,
    stateChanged: result.state !== state,
    preview: previewDiff(state, result.state),
  },
};
```

Implement `observationViewFor` for each read tool (or route all reads through
a small set of typed view models) and add a test that every registered
`get_*` tool output is identical under `full` except for the documented
additive `observability` metadata. Add a test that dry-run payloads never
contain `previewState` or any field absent from the corresponding observation.

## B-03 — The agent tool contract is under-specified

**Severity: High**

Measured from the registry: **237 tools, 3 declared input schemas, 91 `get_*`
tools**. `exportToolSchemas` falls back to a permissive schema for the other
234 tools:

```ts
// tools/registry.ts:241-255
...(tool.inputSchema ?? {
  type: 'object',
  additionalProperties: true,
  ...(DRY_RUN_DOMAINS.has(tool.domain)
    ? { properties: { dry_run: { type: 'boolean', ... } } }
    : {}),
}),
```

Two consequences:

1. `validateToolArgs` is effectively a no-op for most tools, so handlers see
   arbitrary objects. Helpers such as `stringArg` return `''` and
   `numberArg` returns `0` for wrong/missing types
   (`tools/registry-types.ts:78-80`, `:163-170`), silently turning invalid
   agent input into a different command.
2. The text protocol prompt lists only tool names, not descriptions or
   parameter signatures (`providers/session.ts:306-308`). A provider that
   cannot use native tool calls has no way to know required arguments. Native
   tool schemas are also parameterless for 234 tools, so even native providers
   receive almost no contract information.

This is a benchmark-validity issue: differences in score can reflect
argument-guessing ability rather than farm management ability.

**Before:**

```ts
// tool invocation: wrong or missing args are coerced
const productId = stringArg(input, 'productId'); // '' if missing
const acres = numberArg(input, 'acres', 0);      // 0 if missing or wrong type
```

**After:**

```ts
// Every non-placeholder tool declares a closed schema.
const PlantFieldArgs = Type.Object(
  {
    fieldId: Type.String({ minLength: 1 }),
    cropId: Type.String({ minLength: 1 }),
    acres: Type.Number({ exclusiveMinimum: 0 }),
  },
  { additionalProperties: false },
);

export const plantFieldTool: ToolDefinition = {
  name: 'plant_field',
  // ...
  inputSchema: PlantFieldArgs,
  invoke: (state, args) => {
    const input = validateToolArgsOrThrow(args); // VALIDATION_ERROR envelope
    return plantField(state, input);
  },
};
```

While migrating, add a registry contract test:

```ts
for (const tool of TOOL_REGISTRY.filter((entry) => entry.placeholder !== true)) {
  expect(tool.inputSchema, `${tool.name} must declare an input schema`).toBeDefined();
  expect(tool.inputSchema?.additionalProperties).toBe(false);
}
```

For text-protocol providers, render compact signatures into the prompt, not
just names:

```text
plant_field({"fieldId":"string","cropId":"string","acres":"number"})
sell_spot({"lotId":"string","quantity":"number","channel":"string"})
```

Budget these descriptions in the context calculation and cache the rendered
block per phase/tool set.

## B-04 — Seed repetition and ranking of failed attempts distort statistics

**Severity: High**

`planSeasonAttempts` gives every repeat of a seed the same `seed`:

```ts
// season/manager.ts:91-104
for (const modelKey of modelKeys) {
  seeds.forEach((seed, seedIndex) => {
    for (let runNumber = 1; runNumber <= input.runCount; runNumber += 1) {
      attempts.push({
        runId: `${input.seasonId}:${modelKey}:${seed}:${runNumber}`,
        seed,                       // identical across runNumber
        seedIndex,
        runNumber,
        // ...
      });
    }
  });
}
```

For a deterministic engine and provider, `--runs 2` produces the same world
twice (the only variation is provider sampling). Even when provider sampling
varies, identical environment seeds measure sampling noise, not generalization
across seeds. The pilot explicitly expects N=5 repeats per seed
(`season/pilot.ts:20-24`), but `pilotAttemptsFromManifests` overwrites the
actual run number with a global index:

```ts
// season/pilot.ts:97-101
return manifests.map((manifest, index) => ({
  // ...
  runNumber: index + 1, // not the attempt's real run number
}));
```

As a result, per-attempt `runNumber` identity is wrong. `repeatsPerSeed`
(`season/pilot.ts:186-200`) counts distinct global indices per seed/model, so
it can appear correct by accident, but any analysis that groups attempts by
their intended replicate number is unreliable.

Separately, ranking policy is inconsistent:

- `medianNavByModel` (`season/orchestration.ts:431-445`) includes **all**
  manifests, including excluded failures.
- `buildSeasonLeaderboard` filters `excludedFromRanking`
  (`season/reports.ts:82-96`), so the CLI's `medianNavCentsByModel` can differ
  from the leaderboard's median for the same model.
- `buildModelCostReports` also uses the all-attempt median
  (`season/orchestration.ts:477-510`).
- `exportLeaderboard` reads all score cards (`runner/results.ts:909-919`) and
  `RunResultRecord` has no `excludedFromRanking`/`failureClass` field. If the
  managed run path writes score cards for failed attempts, the leaderboard
  ranks them.
- Models may contribute different ranked run counts
  (`runner/results.ts:852-854`), and failures are simply removed, so a model
  with one lucky success can outrank a model with five moderate successes.

**Before:**

```ts
const median = medianTerminalNavCents(manifests.map((m) => m.score.terminal.total));
const ranked = manifests.filter((m) => !m.excludedFromRanking);
```

**After:**

```ts
function effectiveSeeds(seasonSeed: string, runCount: number): string[] {
  return Array.from({ length: runCount }, (_, index) => {
    if (index === 0) return seasonSeed; // preserve the committed seed
    return `${seasonSeed}:replicate:${index + 1}`; // or hash it for privacy
  });
}

// Rank only attempts that completed or reached a valid terminal outcome.
const rankedManifests = manifests.filter((m) => !m.excludedFromRanking);
if (rankedManifests.length < MIN_RANKED_ATTEMPTS) {
  throw new RangeError('not enough ranked attempts for a valid median');
}
```

Recommended policy:

1. Either derive distinct environment seeds per repeat (best for robustness),
   or rename `runCount` to `samplesPerSeed` and document that it measures
   provider sampling noise only.
2. Include `runNumber`, `excludedFromRanking`, and `failureClass` in
   `AttemptManifest`/`RunResultRecord`; filter failed attempts everywhere.
3. Require a minimum number of ranked attempts (for example 5, matching the
   pilot policy) or report a ranked-confidence interval and refuse to publish
   a leaderboard with fewer.
4. `medianNavByModel` and `buildModelCostReports` must call the same ranked
   filter as the leaderboard.

## B-05 — Provenance, sealing, and manifests are not verified

**Severity: High**

`runner/results.ts` contains an entire provenance and sealing API:

- `buildResultProvenance` (`:394-422`);
- `resultProvenanceFingerprint` (`:424-429`);
- `verifySealedRunResultRecord` (`:431-463`);
- `createSealedRunResultRecord` (`:554-589`).

No production path writes a sealed result or verifies a provenance
fingerprint. The season path writes `AttemptManifest` records with
`contentHash` (`season/orchestration.ts:418-421`) and
`createSeasonManifestBundle` computes `archiveSeal`
(`season/manifests.ts:38-52`), but `readSeasonManifest` only performs a shallow
shape check (`season/manifests.ts:151-185`) and never recomputes attempt
content hashes or the seal.

The manifest writer also silently replaces an existing finalized file:

```ts
// season/manifests.ts:118-129
await writeFile(temporaryPath, ..., { flag: 'wx' });
await rename(temporaryPath, path); // replaces an existing manifest
```

Additionally, `orchestrateSeason` records an archive path equal to the run ID:

```ts
// season/orchestration.ts:254-264
live = startSeasonAttempt(live, outcome.attempt.runId);
live = failureClass === null
  ? completeSeasonAttempt(live, outcome.attempt.runId, manifest.runId)
  : failSeasonAttempt(live, outcome.attempt.runId, failureClass, manifest.runId);
```

`completeSeasonAttempt` requires a non-empty archive path, so passing the run
ID satisfies the type but points at no archive. CLI output then shows an
`archivePath` that is actually an ID. `assertSeasonCloseable` would later try
to read it as a file.

**Before:**

```ts
await writeSeasonManifest(dataDir, seasonId, manifests, generatedAt);
// read back without verification
```

**After:**

```ts
export function validateSeasonManifestBundle(bundle: SeasonManifestBundle): void {
  for (const attempt of bundle.attempts) {
    const expected = attemptContentHash(attempt);
    if (attempt.contentHash !== expected) {
      throw new TypeError(`manifest ${attempt.runId} content hash mismatch`);
    }
  }
  if (bundle.archiveSeal !== undefined) {
    const expectedSeal = sealManifestContentHashes(bundle.attempts);
    if (bundle.archiveSeal !== expectedSeal) {
      throw new TypeError('season manifest seal mismatch');
    }
  }
}

await writeFileAtomicExclusive(path, JSON.stringify(bundle, null, 2));
```

`writeFileAtomicExclusive` should write the temp file, then use an exclusive
link/rename strategy that fails if the final path already exists (or compare
the existing content and return success only for an identical manifest).

The attempt-to-archive link should carry the real archive path or a content
digest, not the run ID. If archives are not written in a given mode, leave the
field absent and make `archiveSeal` explicitly nullable.

## B-06 — Provider and tool evidence is not retained

**Severity: High**

`TranscriptEntry` records prompt fingerprints, usage, latency, and tool names
(`providers/session.ts:68-89`). It is returned from `runProviderDay` but only
aggregated by `executeAttempt`; it is never persisted. Persisted
`transcript_entry` rows contain only tick, phase, round, tool names, and error
code (`persistence/run-store.ts:253-263`). They do not contain:

- the canonical tool arguments or their hash;
- the provider response text or content hash;
- per-request usage/latency;
- the prompt hash/template identity beyond an in-memory entry;
- failure class or request ID;
- model settings (temperature, max tokens, timeout, tool mode).

`RunResultRecord.usage` contains only aggregate tokens and optional wall-clock
cost. There is no way to audit why a model made a decision or to reproduce a
specific action from persisted evidence.

**Before:**

```ts
session.transcript.push({
  tick, phase, round,
  toolCalls: [name],          // name only
  errorCode: result.ok ? null : result.code,
});
```

**After:**

```ts
interface PersistedToolCall {
  readonly name: string;
  readonly argsHash: string;        // canonical hash, always
  readonly argsPreview?: unknown;   // bounded/redacted, opt-in
}

interface PersistedProviderTurn {
  readonly runId: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly tick: number;
  readonly phase: Phase;
  readonly round: number;
  readonly requestId: string;
  readonly promptHash: string;
  readonly promptTemplateHash: string;
  readonly promptChars: number;
  readonly channel: 'native' | 'text' | 'none';
  readonly toolCalls: readonly PersistedToolCall[];
  readonly usage: ProviderUsage;
  readonly latencyMs: number;
  readonly errorCode: string | null;
  readonly failureClass: FailureClass | null;
}
```

Persist one row per provider turn in the run database (or an append-only
`transcript.jsonl` referenced by the archive), bounded by a retention policy.
Record model settings on the attempt manifest/provenance, not in free-form
stdout. Redact credentials before any artifact is written.

## B-07 — Failure classification and success semantics are inconsistent

**Severity: High**

The project defines a failure taxonomy in
`runner/failure-classification.ts:1-51`, including `no_action_response` and
`harness_error`. `classifyFailure` has no production caller. The provider loop
instead decides outcomes ad hoc:

- a day of empty/no-action responses returns `completed`, not
  `no_action_response` (`providers/session.ts:776-820`);
- malformed JSON responses increment `malformedResponses` but still advance
  phases and can complete the day;
- `QUEUED` and `PARTIAL_FILL` are legitimate accepted outcomes, but the
  dispatcher marks only `OK` as successful:

```ts
// runner/dispatcher.ts:1300
const ok = result.code === 'OK';
```

That makes a successful queued work order or partial input fill look like a
failure in envelopes, transcript error counts, and `failureCounts`. Three
identical queued calls can also trip the failure lock. Drivers disagree with
this interpretation (`runner/lifecycle-drivers.ts:812`).

**Before:**

```ts
const ok = result.code === 'OK';
```

**After:**

```ts
const ACCEPTED_CODES = new Set(['OK', 'QUEUED', 'PARTIAL_FILL']);
const ok = ACCEPTED_CODES.has(result.code);

// At the end of a day, classify once from recorded evidence:
outcome = classifyFailure({
  hasProviderError,
  interrupted,
  harnessError,
  agentFailure,
  responseText: lastResponseText,
  toolCallCount: dayToolCalls,
  phaseClosedWithRoundsRemaining,
});
```

Add a run-level policy: an attempt with a `harness_error` is excluded and
recorded; a day with no tool calls and no provider error may be
`no_action_response` (or deliberately scored as passivity, but that choice
must be explicit in the taxonomy and report). Update
`tool-codes.ts` to include every accepted code, and add a test that
`ok`/failure counts are consistent across dispatcher, direct path, drivers,
and provider session.

## B-08 — Transient provider failures are not retried or preflighted

**Severity: High**

`ProviderError.retryable` exists (`providers/types.ts:53-70`) but is never
read. A single `429`, timeout, or transient server error ends the attempt and
excludes it from ranking. With no retry, a model can lose an entire season
sample because of a provider hiccup, which biases rankings toward whichever
run avoided the failure.

`preflightProvider` (`providers/preflight.ts:50`) is implemented and used by
`farmbench models`, but `season` never calls it before spending the matrix.
Invalid credentials, an unavailable model, or a context window below the
planned prompt are discovered only when attempts fail.

**Before:**

```ts
const adapter = createSeasonAdapter(provider, modelKey, settings, writeError);
// immediately run the full matrix
```

**After:**

```ts
const preflight = await preflightProvider(adapter, modelKey, {
  tools: providerToolsForSession(session, perturbation),
  expectedContextTokens: requiredPromptTokens,
  requireModelListed: true,
  secrets: [settings.openRouterApiKey ?? ''],
});
if (!preflight.ok) {
  // write a single blocked-attempt manifest with preflight evidence
  return blockedAttempt(attempt, preflight);
}
```

For retries, use a bounded policy around only retryable errors:

```ts
for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
  try {
    return await adapter.invoke(request);
  } catch (error) {
    const classified = classifyProviderError(adapter.name, error);
    if (!classified.retryable || attempt === MAX_RETRIES) throw classified;
    await delay(backoffMs(attempt), options.signal);
  }
}
```

Record every retry in the transcript and report the total retry count. If the
benchmark policy forbids retries, make that explicit and report provider
failures as a separate reliability metric rather than silently excluding
attempts.

## B-09 — Season defaults and exposed run modes are not benchmark-appropriate

**Severity: High**

The default season horizon is **one day**:

```ts
// season/orchestration.ts:193
const days = options.daysPerAttempt ?? 1;

// season/cli.ts:235
let days = 1;
```

The project describes a long-horizon farming benchmark, but a default season
of one day produces almost no agronomic signal. `SEASON_HORIZON_DAYS = 365`
exists in `season/manager.ts:6` but is unused.

The season CLI also omits run-mode controls. Observability and perturbation
exist in `settings`; difficulty/ruleset/spatial/livestock options exist only in
the runner types, so the season path needs explicit option plumbing:

- no `--observability`, despite `FARMBENCH_OBSERVABILITY` and
  `settings.observability`;
- no `--perturbation`, despite `FARMBENCH_PERTURBATION` and
  `settings.perturbation`;
- no `--difficulty`, `--ruleset`, `--cellM`, or `--livestock-detail`;
- `orchestrationOptions` (`season/cli.ts:99-117`) passes stance, inspection
  probability, and max rounds, but not observability, perturbation, or
  difficulty.

The environment settings for observability/perturbation are therefore ignored
by the season command even though `run` honors analogous flags.

**Before:**

```ts
const orchestrationOptions = {
  dataDir,
  daysPerAttempt: options.days,
  maxParallelRuns,
  // stance, inspectionProbability, maxRounds...
};
```

**After:**

```ts
const orchestrationOptions: OrchestrationOptions = {
  dataDir,
  daysPerAttempt: options.days,
  observability: options.observability ?? settings.observability,
  perturbation: options.perturbation ?? settings.perturbation,
  // Add these to OrchestrationOptions and pass them into createRun.
  difficulty: options.difficulty,       // default 'standard'
  rulesetId: options.rulesetId,         // default 'standard'
  spatial: options.spatial,
  livestockDetail: options.livestockDetail,
  // ...
};
```

Set the default horizon to `SEASON_HORIZON_DAYS` (or require an explicit
horizon), extend `OrchestrationOptions` and `executeAttempt`/`createRun` for
the missing mode fields, and validate an upper bound so a typo cannot launch a
multi-year matrix.

## B-10 — Leaderboard and result-file semantics do not encode exclusion

**Severity: High**

`RunResultRecord`/`SealedRunResultRecord` have `outcome` but no
`excludedFromRanking` or `failureClass` (`runner/results.ts:141-227`).
`buildLeaderboard` groups every record it receives, and `exportLeaderboard`
loads every `.json` under `results/` for the season
(`runner/results.ts:619-672`, `:909-919`). If a failed attempt's score card is
written (as `failManagedRun` does in `persistence/run-manager.ts:139-148`), the
leaderboard ranks its forced-liquidation NAV.

Season reports avoid this only because they build result records from
already-filtered manifests. A future run-store integration would reintroduce
the problem unless the record schema carries the exclusion flag.

**Before:**

```ts
const records = await loadRunResultRecords(dataDir, seasonId);
const leaderboard = buildLeaderboard(records);
```

**After:**

```ts
const records = (await loadRunResultRecords(dataDir, seasonId))
  .filter((record) => record.excludedFromRanking !== true);

if (records.length === 0) {
  throw new RangeError('no ranked results for this season');
}
const leaderboard = buildLeaderboard(records);
```

Add to `RunResultRecordSchema`:

```ts
excludedFromRanking: Type.Boolean(),
failureClass: Type.Optional(
  Type.Union([
    Type.Literal('provider_failure'),
    Type.Literal('agent_failure'),
    Type.Literal('no_action_response'),
    Type.Literal('round_budget'),
    Type.Literal('interrupted'),
    Type.Literal('harness_error'),
  ]),
),
```

Apply the same filter in `medianNavByModel`, `buildModelCostReports`,
`buildSeasonReport`, and `exportLeaderboard`.

## B-11 — Validity Gate V2 contradicts the manifest exclusion policy

**Severity: High**

`evaluateOutcomes` treats only `harness_error` as excludable:

```ts
// validity/gates.ts:249-289
const shouldExclude = outcome.status === 'harness_error';
if (outcome.excluded !== shouldExclude) failures.push(outcome.runId);
```

`orchestrateSeason` excludes every non-null failure class:

```ts
// season/orchestration.ts:400-401
excludedFromRanking: failure !== null,
```

So a season with a provider failure is internally consistent for ranking but
would fail V2 if the gate receives the manifest's exclusion flag. Either the
gate policy or the manifest semantics must change. If the intended policy is
"failed attempts are retained but excluded from ranking," V2 should require
exclusion for every non-completed terminal status (and require same-seed
replacement only for harness errors).

**After:**

```ts
const mustBeExcluded =
  outcome.status === 'agent_failure' ||
  outcome.status === 'provider_failure' ||
  outcome.status === 'no_action_response' ||
  outcome.status === 'round_budget' ||
  outcome.status === 'interrupted' ||
  outcome.status === 'harness_error';

if (outcome.excluded !== mustBeExcluded) failures.push(outcome.runId);
```

Then add a contract test that a season manifest and its V2 evidence cannot
disagree about exclusion.

## B-12 — Prompt budgeting measures the wrong thing and omits tool-schema cost

**Severity: Medium (High in long runs)**

`buildDayPrompt` calls the amount `maxObservationChars`, but compares it to the
**entire prompt length**:

```ts
// providers/session.ts:317-325
const estimatedChars = prompt.length;
return {
  window: {
    maxObservationChars,
    overflow: estimatedChars > maxObservationChars,
```

The prompt includes the full memory object, including its archive:

```ts
// providers/session.ts:312
`Memory: ${JSON.stringify(session.run.state.memory ?? { sections: {}, scratchpad: '' })}`,
```

The memory archive can retain up to `MEMORY_ARCHIVE_ENTRY_LIMIT = 1000`
entries (`engine/memory.ts:43-48`), and each entry can contain large strings.
The prompt also includes all notices and the day transcript. The check does
not include native tool schemas, which are sent to providers separately and
can add substantial tokens.

For a model whose context is not advertised, `discoverObservationChars`
defaults to 12,000 characters (`providers/session.ts:243-253`). This is roughly
3,000 tokens by the fixed 4-chars/token estimate, before tool schemas and
output tokens. Context failure is therefore likely for normal observations,
especially with Ollama where the adapter reports context 0 unless explicitly
configured.

**Before:**

```ts
const body = JSON.stringify(observation);
const prompt = [template, tools, memory, transcript, body].join('\n');
// fail the whole day if prompt.length > maxObservationChars
```

**After:**

```ts
const memory = session.run.state.memory;
const promptMemory = memory === undefined
  ? { sections: {}, scratchpad: '' }
  : { sections: memory.sections, scratchpad: memory.scratchpad }; // no archive

const sections = [
  { text: systemPrompt, priority: 'required' },
  { text: toolSignatureBlock, priority: 'required' },
  { text: observationSummary, priority: 'required' },
  { text: noticeWindow(observation.notices, MAX_NOTICES), priority: 'optional' },
  { text: JSON.stringify(promptMemory), priority: 'optional' },
  { text: transcriptWindow, priority: 'trim-first' },
];
const budget = contextTokens - outputReserveTokens - toolSchemaTokens;
const prompt = fitSections(sections, budget); // record what was trimmed

if (!prompt.fits) {
  recordTranscriptEntry({ errorCode: 'CONTEXT_OVERFLOW', ... });
  return result('provider_failure', 'provider_failure');
}
```

Record the estimated token count, actual provider prompt tokens, overflow
headroom, and whether optional sections were trimmed. Cache tool-schema token
cost per phase/perturbation.

## B-13 — Calibration and methodology evidence are weaker than named

**Severity: Medium**

- `calibrateCatalogRevenue` multiplies the catalog yield ceiling by base price
  (`validity/calibration.ts:45-83`). It validates catalog plausibility, not the
  simulation's realized yield, quality, losses, or economics.
- `navIdentity` in `validity/methodology.ts:25-41` builds a fabricated
  two-entry ledger and checks that it balances. It does not validate a real
  run's NAV against the balance sheet, so it does not establish the stated
  methodology identity for persisted runs.
- `runRandomizedExamples` checks four pure helper families (round-trip,
  frost ordering, wet-spring retention, harvest-loss delay) rather than
  end-to-end engine invariants (`validity/nightly-harness.ts:105-163`).
- `runNightlyHarness` runs only two driver samples per driver by default and
  only day-granularity drivers unless `includeYearDrivers` is true
  (`validity/nightly-harness.ts:56-58`, `:238-241`).

These checks are useful smoke tests, but they should not be described as
calibration of the benchmark. Add end-to-end evidence:

1. Compare simulated crop yield/quality distributions against the calibration
   bands in `validity/calibration-bands-late.ts` over a seed sweep.
2. Reconcile every persisted run's opening/terminal NAV against the ledger and
   both asset bases; fail V4/V8 if any run does not reconcile.
3. Include year-granularity drivers in the nightly minimum or explicitly
   document that the gate covers only day drivers.
4. Report sample size, seed set hash, and confidence bands alongside each
   calibration metric.

## B-14 — Performance suite is a smoke test, not a benchmark budget

**Severity: Medium**

`runPerformanceSuite` (`validity/performance.ts:138-173`) measures:

- one catalog load;
- one `endPhase` median;
- one observation build;
- one scoring call (`computeNav`, not full `scoreFarmRun`);
- one `get_observation` dispatch round;
- one scripted provider day with an empty script.

It uses `measureBudget`, which runs the function six times (one warmup, one
untimed sample, four timed), and the provider-day sample is not representative
of a real model session. Wall-clock budgets with a single machine and no GC
control can be flaky in CI.

**After:**

- measure p50 and p95 over a fixed number of warm samples;
- separate engine CPU from persistence and provider I/O;
- use a scripted provider that executes a representative action batch;
- record CPU time (`process.cpuUsage`) and heap growth in addition to
  wall-clock time;
- pin budgets to a dedicated performance job and compare against a committed
  baseline rather than a fixed millisecond value.

## B-15 — A fully failed season crashes instead of producing an evidence report

**Severity: Medium**

`buildSeasonReport` always builds a ranked leaderboard:

```ts
// season/reports.ts:130-139
leaderboard: buildSeasonLeaderboard(manifests),
allAttemptsLeaderboard: buildSeasonLeaderboard(manifests, { includeExcluded: true }),
```

`buildSeasonLeaderboard` throws when every attempt was excluded
(`season/reports.ts:90-94`). `runSeasonCli` calls `buildSeasonReport` outside
its `try` block (`season/cli.ts:140-155`), so a provider outage that fails every
attempt produces an uncaught exception instead of a report that records the
failed season, usage, and failure classes.

**After:**

```ts
const ranked = manifests.filter((manifest) => !manifest.excludedFromRanking);
const leaderboard = ranked.length === 0 ? null : buildSeasonLeaderboard(ranked);
const report = {
  ..., leaderboard, allAttemptsLeaderboard: buildSeasonLeaderboard(manifests, { includeExcluded: true }),
};
```

Update `SeasonReportSchema` to allow `leaderboard: null` and make the CLI print
a clean failure summary plus the manifest path. The report is most valuable
exactly when an experiment fails.

## Target benchmark architecture

```
SeasonRunner
  ├─ load catalog once (immutable for the season)
  ├─ commit seed set (commitment + public fingerprint)
  ├─ plan attempts (unique effective seeds, model × seed × replicate)
  ├─ preflight each model (credentials, model, context, tools)
  └─ bounded worker pool (per-provider limiter, AbortSignal propagation)
      └─ AttemptRunner
          ├─ createRun(catalog, seed, runConfig)
          ├─ createManagedRun → run.sqlite + lock
          ├─ createSession(persistence: { runId, store })
          ├─ ProviderSession
          │   ├─ cached context/tool discovery
          │   ├─ prompt builder with a token budget
          │   ├─ provider adapter with timeout/abort/retry policy
          │   └─ persisted provider/tool transcript (args hash, usage, errors)
          ├─ score on terminal state (holding/forced bases)
          ├─ finish/fail managed run → score card + close/release
          ├─ write run manifest + archive manifest
          └─ record attempt manifest (content hash, failure class, archive link)
      └─ write season manifest (verified, immutable) + report + leaderboard
```

The key architectural rule: **the scored path and the inspection path must use
the same artifacts.** A season result should be reproducible from
`runs/<provider>/<model>/<runId>/run.sqlite`, `manifest.json`,
`archive.json`, and the score card under `results/`.

## Measurement checklist

Before publishing a benchmark result, verify all of the following:

- [ ] Every attempt has a persisted run store, state hash chain, and archive.
- [ ] Every ranked attempt has at least N successful runs, or the report
      explicitly discloses a smaller sample.
- [ ] Failed attempts are excluded by the same predicate in the manifest,
      result file, leaderboard, and validity gate.
- [ ] Effective seeds are unique per replicate or `runCount` is documented as
      provider sampling noise.
- [ ] Model settings (temperature, max tokens, timeout, native/text mode) are
      recorded in provenance.
- [ ] Tool arguments or their hashes are persisted for each action.
- [ ] Observability and perturbation apply to every agent-visible read path.
- [ ] Context discovery is cached and the prompt budget includes tool schemas
      and output reserve.
- [ ] Provider timeouts cancel the underlying request.
- [ ] Model preflight passes before the matrix starts.
- [ ] Season and result manifests verify their content hashes on read.
