# Integration Gaps: Implemented but Not Wired

The user-facing instruction for this audit was explicit: code that is not
called should be treated as a possible integration defect, not automatically
deleted. This document inventories the most important implemented-but-unwired
pieces and proposes where each should be connected. Tests may exercise some of
these APIs; the table below refers to **production callers under `src/`**.

## Wiring map

| Capability | Implementation | Production caller today | Target integration |
|---|---|---|---|
| Managed run directory, lock, SQLite store | `persistence/run-manager.ts:47-84` | None | `season/orchestration.ts` attempt execution |
| Finish/fail managed run + score card | `persistence/run-manager.ts:128-148` | None | Attempt terminal handling |
| Phase persistence / snapshots / transcript | `runner/dispatcher.ts:122-129`, `:463-483` | None supplies `SessionPersistence` | `createSession` from season runner |
| Sealed result provenance | `runner/results.ts:394-463`, `:554-589` | None | Score-card write and bundle publication |
| Stewardship report | `runner/stewardship.ts:43-76` | None | Attempt manifest and result record |
| NAV audit | `runner/results.ts:1006-1035` | None | Report/leaderboard audit output |
| Operator telemetry | `runner/dispatcher.ts:427-455` | None | Attempt manifest / run report |
| Failure taxonomy | `runner/failure-classification.ts` | Tests/API only | Provider day outcome |
| Tool code inventory | `tools/tool-codes.ts` | None | Dispatcher result classification |
| Difficulty catalog/state physics | `runner/difficulty.ts:110-188` | Scenario re-export only | `createRun` / standard system assembly |
| Supply-shock tick | `engine/supply-shocks.ts:307-340` | None | `createMarketSystem` options from catalog |
| Equipment catalog view | `engine/machinery-system.ts:45-54` | Tools only | Standard system assembly |
| Climate catalog | `catalog/climate.ts` | None | `createClimateSystem` / regime roll |
| Ecosystem finance programs | `engine/finance-system.ts:59-64` | None | Finance system options from catalog |
| Preflight | `providers/preflight.ts:50-209` | `farmbench models` only | Season start |
| Seed mode | `settings.ts:19`, `:55`, `:137` | None | Seed selection in CLI/season |
| Structured logger | `logging.ts:33-72` | Smoke command only | Run/season operator logs |
| Perturbation helpers | `runner/perturbation.ts:190-244` | Prompt/call translation only | Tool schema/rendered descriptions and area display |
| Seed disclosure checks | `validity/disclosure.ts:37-85` | Tests only | Manifest/publication artifact gate |
| Result comparison | `runner/results.ts:526-552` | None | Bundle/counterfactual audit |
| Report rebuild without invented identity | `runner/results.ts:1131-1161` | None | `cli/commands/report.ts` |
| Leaderboard writer | `runner/results.ts:923-952` | `exportLeaderboard` only | Season report publication |
| Run archive/lock lifecycle | `persistence/archive.ts`, `run-directory.ts` | CLI commands on manually supplied dirs | Managed run finalization |
| Season horizon constant | `season/manager.ts:6` | Exported only | Season default and validation |
| Round/day constant | `engine/clock.ts:52` | Exported only | Remove stale value or use for budget checks |

## INT-01 — Managed run lifecycle is never used

**Severity: High**

`createManagedRun` creates the run directory, acquires an exclusive writer
lock, opens SQLite, and writes the opening snapshot
(`persistence/run-manager.ts:47-84`). `finishManagedRun` and `failManagedRun`
score the run and persist a result card (`:128-148`).

No production code calls them. The season runner uses an in-memory session and
writes only a manifest. The CLI inspection commands therefore have no
canonical run artifact to inspect.

**Wire-in shape:**

```ts
const opened = await createManagedRun({ dataDir }, {
  provider: adapter.name,
  modelKey: attempt.modelKey,
  runId: attempt.runId,
  seed: attempt.seed,
  catalogHash: run.catalogHash,
  state: run.state,
});

try {
  const session = createSession(run, capacity, {
    runId: attempt.runId,
    store: opened.store,
  });
  // run days...
  const score = await finishManagedRun({ dataDir }, opened, attempt.seasonId);
  // write run manifest + archive manifest
} catch (error) {
  await failManagedRun({ dataDir }, opened, attempt.seasonId, 'harness_error');
  throw error;
} finally {
  opened.store.close();
  await opened.lock.release();
}
```

Two fixes are required before wiring: `finishManagedRun`/`failManagedRun`
currently do not close the store or release the lock, and
`createManagedRun` should clean up its directory/lock if opening the store or
writing the opening snapshot fails.

## INT-02 — `SessionPersistence` has no producer

**Severity: High**

`ToolSession.persistence` is optional and every commit path checks for it:

```ts
// runner/dispatcher.ts:463-483
if (session.persistence === undefined) return;
```

No `createSession` call site passes a persistence object. Therefore the entire
snapshot/day-log/transcript/inference-request write path is dead in production.
This is also why `verify-run`, `replay`, and `timeline` cannot operate on
season output.

Wire the `SessionPersistence` from `createManagedRun` into the session, and
pass `runId`/`store` through `orchestrateSeason` and any future run loop. Add
a smoke test that runs a one-day managed attempt and asserts:

- `run.sqlite` exists;
- `run_meta.status` transitions to completed;
- one opening snapshot plus phase snapshots exist;
- `day_log` and `transcript_entry` are non-empty;
- `run_score` reconciles with `scoreFarmRun`.

## INT-03 — Sealed results and provenance fingerprints are dead

**Severity: High**

`createSealedRunResultRecord` validates provenance and produces schema v2
(`runner/results.ts:554-589`); `verifySealedRunResultRecord` validates it on
read (`:431-463`); `resultProvenanceFingerprint` computes a stable fingerprint
(`:424-429`). No result writer uses any of them.

Moreover, the schema has no field for the fingerprint itself, so
`verifySealedRunResultRecord` cannot detect a tampered provenance record — it
only checks shape and provider/model consistency.

**Wire-in:**

1. Add `provenanceFingerprint` to `SealedRunResultRecordSchema`.
2. Build provenance in `executeAttempt` from the actual rules, catalog,
   scoring, engine build, CLI identity, model settings, horizon, season
   commitment, and bundle hash.
3. Write the sealed record through `writeRunResultRecord`.
4. On read, recompute the fingerprint and fail with a typed evidence error.

```ts
const sealed = createSealedRunResultRecord(record, buildResultProvenance({
  rulesHash: hashRuleset(runConfig),
  catalogHash: run.catalogHash,
  scoringHash: hashScoringPolicy(),
  engineBuildHash: ENGINE_BUILD_HASH,
  cliRunnerIdentity: `${VERSION}:${process.platform}`,
  provider: adapter.name,
  modelKey: attempt.modelKey,
  modelSettings: dayOptions,
  horizonDays: days,
  seasonCommitment: commitment.fingerprint,
  bundleHash: bundle.hash,
}));
await writeRunResultRecord(dataDir, sealed);
```

## INT-04 — Stewardship and NAV audit reports have no producer

**Severity: Medium**

`buildStewardshipReport` (`runner/stewardship.ts:43-76`) is never called, so
the `stewardship` field in `RunResultRecord` and the sealed schema is always
absent from generated results. `buildRunNavAudit`
(`runner/results.ts:1006-1035`) is likewise unused.

Wire both into attempt finalization:

```ts
const stewardship = buildStewardshipReport({
  opening: openingState,
  terminal: session.run.state,
  horizonDays: days,
  openingNavCents: score.opening.total,
  terminalNavCents: score.terminal.total,
});

const navAudit = buildRunNavAudit(record);
// include navAudit in report/evidence artifacts, not in the score itself
```

The stewardship report is explicitly non-scoring. Keep it beside NAV and
report it in the season report; do not merge it into the leaderboard.

## INT-05 — Failure classification is not used

**Severity: High**

`runner/failure-classification.ts` defines the taxonomy and
`classifyFailure`, but the provider loop never calls it. It uses ad hoc
booleans instead:

- `runProviderDay` returns `completed` for a day with no model actions;
- malformed text is counted but not classified;
- `harness_error` is only produced by a crash outside `invokeToolCore`.

Wire `classifyFailure` at the day outcome boundary and record the result on the
transcript and attempt manifest. Preserve the distinction between
`no_action_response` (model silence), `agent_failure` (invalid or aborted
action), `provider_failure` (transport/API), and `harness_error` (runtime bug).

## INT-06 — Tool result codes are an unenforced inventory

**Severity: Medium**

`tools/tool-codes.ts` contains a large code inventory, canonical aliases, and
`isKnownToolCode`/`canonicalToolCode`, but no production code calls them.
`ToolInvocationResult.code` is `string` (`tools/registry-types.ts:9-13`), and
the dispatcher only compares codes to `OK`.

A new handler can return a typo or a code missing from the inventory without a
compile error. The boundary test may scan literals, but it does not make the
runtime use the canonical form.

Wire the taxonomy into the bridge:

```ts
function normalizeResult(result: ToolInvocationResult): ToolInvocationResult {
  if (result.code !== 'OK' && !isKnownToolCode(result.code)) {
    throw new Error(`unregistered tool result code: ${result.code}`);
  }
  return { ...result, code: canonicalToolCode(result.code) };
}
```

Define `ToolResultCode` as the union/set and use it in the tool contract.
Decide explicitly whether boundary codes (`UNKNOWN_TOOL`, `PHASE_NOT_ALLOWED`)
are canonical or aliases, and make the same predicate drive `ok`, telemetry,
and failure counting.

## INT-07 — Difficulty physics and climate/supply/equipment options are disconnected

**Severity: High**

These are distinct gaps with a shared cause: system assembly is duplicated and
does not consume all catalog inputs.

### 7a. Difficulty catalog/state helpers

`applyDifficultyToState` and `applyDifficultyToCatalog`
(`runner/difficulty.ts:110-188`) are exported but not called by `createRun`.
The normal path uses `applyRunConfigToState` (`engine/run-config.ts:272-308`),
which scales cash and writes labels but does **not** apply the parcel-quality
multiplier. The event system does apply the shock multiplier at runtime.

Recommended integration: make one resolver own all difficulty effects. Add
parcel quality and catalog shock policy to `applyRunConfigToState`, or call
the existing helpers from `createRun` and delete the duplicate capital logic
by making them delegate to one implementation.

### 7b. Supply shocks

`createSupplyShockSystem` (`engine/supply-shocks.ts:307-340`) is implemented
and `createMarketSystem` accepts a `supplyShocks` option
(`engine/market-system.ts:82-110`), but `createStandardSystems` calls
`createMarketSystem(options.grainHandling)` without the option
(`engine/systems.ts:115`). The optional `supplyShocks` tick slot in
`StandardSystemOptions` is never supplied by the facade or dispatcher.

Result: the catalog's `supplyShocks` definitions are validated and loaded but
never generate shocks in a standard or season run. The `get_supply_shocks`
tool can only inspect state that is never populated.

Recommended integration:

```ts
const systemOptions: StandardSystemOptions = {
  // ...
  supplyShocks: run.catalog.supplyShocks === undefined
    ? undefined
    : createSupplyShockSystem({
        definitions: run.catalog.supplyShocks.shocks,
        products: run.catalog.products,
        seed: run.seed,
      }),
};
```

### 7c. Equipment tick view

`createMachinerySystem` reads `options.equipment` for fuel rates and tank
capacities (`engine/machinery-system.ts:45-54`, `:279-303`). Neither
`facade.endPhase` nor `dispatcher.createSession` passes
`run.catalog.equipment`, so machinery ticks use the fallback burn table.
Tools and work-order planning use the real catalog, creating a split-brain
between planning and execution.

Recommended integration: add `equipment: run.catalog.equipment` to the single
system-options factory and assert that every catalog-driven option is present
in the assembled standard system set.

### 7d. Climate catalog

`catalog/climate.ts` loads and validates regimes, but `createClimateSystem`
(`engine/weather.ts:548-559`) takes no catalog argument, and
`climateRegimeForYear` hard-codes probabilities and regime shapes
(`engine/weather.ts:387-400`, `:418-466`). Editing the climate catalog has no
effect on weather.

Recommended integration: pass the catalog regimes into the climate system,
derive the annual probabilities and duration bands from the catalog, and keep
the hard-coded tables only as a compatibility fallback with a recorded source.

### 7e. Ecosystem finance programs

`createFinanceSystem` accepts `ecosystemPrograms`
(`engine/finance-system.ts:59-64`), but no standard system assembly supplies
it. If ecosystem markets are meant to settle at contract end, the finance
system will use its default empty program list.

Wire the catalog program list through the same system-options factory.

## INT-08 — Preflight is not part of season execution

**Severity: High**

`preflightProvider` is a complete credential/model/context/tool probe
(`providers/preflight.ts:50-209`), but only `farmbench models` calls it.
`farmbench season` immediately creates adapters and spends the matrix.

Wire preflight before planning attempts or before the first provider call:

- fail fast on missing credentials or unlisted model;
- verify the model context can hold the prompt + tool schemas + output reserve;
- record the preflight result in the season manifest;
- emit one blocked-attempt evidence row per model rather than N identical
  provider failures.

## INT-09 — `FARMBENCH_SEED_MODE` is parsed but unused

**Severity: Medium**

`settings.ts` validates `FARMBENCH_SEED_MODE` as `random` or `fixed` and
returns it (`:19`, `:55`, `:78-80`, `:137`). No consumer reads
`settings.seedMode`; CLI commands default to seed `'1'` or a literal
`'season-seed'`.

This is an operator-facing contract that currently does nothing. Wire it into
seed resolution:

```ts
function resolveSeed(settings: FarmBenchSettings, explicit?: string): string {
  if (explicit !== undefined) return explicit;
  if (settings.seedMode === 'fixed') return '1';
  return randomUUID(); // or a cryptographically random hex seed
}
```

Then record the chosen seed/commitment policy in the manifest. Do not silently
ignore the setting.

## INT-10 — Structured logging is only used by `smoke`

**Severity: Low**

`createLogger` (`logging.ts:33-72`) provides level filtering and secret
redaction, but only `cli/commands/smoke.ts:55-56` constructs a logger.
Run/season/provider paths use direct `console` output via CLI callbacks and
throw errors without structured logs.

Wire the logger into the CLI environment once, pass it through run/season
options, and log lifecycle events (run created, phase committed, provider
attempt failed, archive written) with run/day/phase/tool context. Logging must
remain best-effort and must never change a benchmark outcome.

## INT-11 — Perturbation helpers are partially wired

**Severity: Medium**

`perturbedParameterOrder` and `displayArea` (`runner/perturbation.ts:190-244`)
have no callers. The `reordered` profile reverses JSON object keys
(`:144-180`), which has no semantic effect on JSON objects, and the prompt only
adds a sentence claiming parameters are reversed. The `units` profile translates
`area_hectares` but does not render tool parameters or displayed areas in
hectares.

As a result, two advertised robustness profiles are weak or no-ops. Wire the
helpers into:

- the provider tool schema renderer (reverse/display the parameter order that
  the model actually sees);
- any observation/report field that displays acres;
- tests that assert each profile produces a distinct, intended interface.

Do not change the engine or canonical tool semantics; these are boundary
transformations.

## INT-12 — Seed disclosure and commitment helpers are not enforced

**Severity: Medium (High if manifests are published)**

`validity/disclosure.ts` provides `buildSeedDisclosure`,
`assertSeedDisclosure`, and `promptParityGate`, but only tests call them.
Meanwhile `AttemptManifest` carries `seed` (`season/orchestration.ts:39`,
`:393`), `writeSeasonManifest` writes every seed, and the season CLI prints
`seeds` in its JSON output.

If manifests or CLI output are treated as public artifacts, raw operator seeds
are disclosed, contradicting the disclosure module's own contract. Choose an
explicit policy:

- keep raw seeds in operator-only storage and publish only
  `commitment`/`seedFingerprint`; or
- run `assertSeedDisclosure` over every public bundle and strip seeds with
  `stripPrivateArtifactFields` before writing.

The second option requires a migration of manifest schemas so readers can
verify a commitment without receiving the seed.

## INT-13 — Result comparison and report rebuild are dead

**Severity: Low (Medium for auditability)**

`compareRunResultRecords` (`runner/results.ts:526-552`) is designed for
submission/counterfactual audits but has no caller. `rebuildReportFromStoredScore`
(`runner/results.ts:1131-1161`) explicitly avoids inventing identity, but
`cli/commands/report.ts:33-41` builds a fake record with
`provider: 'local'`, `modelKey: 'local'`, and `seasonId: 'local'` instead.

Wire the rebuild helper into `report`:

```ts
const report = rebuildReportFromStoredScore(runId, score, {
  archivePath: `${dir}/archive.json`,
  transcriptPath: `${dir}/transcript.json`,
  ...(exploitEvidence.length === 0 ? {} : { exploitEvidence }),
});
```

Use `compareRunResultRecords` in bundle/counterfactual verification and include
`usage`, `provenance`, and `humanBaseline` in its compared fields (currently
only identity and score-facing fields are compared).

## INT-14 — Leaderboard writer and season artifact publication are split

**Severity: Medium**

`writeLeaderboard`/`exportLeaderboard` exist and validate output, but the
season path builds an in-memory leaderboard in `buildSeasonReport` and never
calls either writer. `farmbench leaderboard <season>` can therefore disagree
with the season report or fail because no result cards exist.

Wire the season report writer to the same leaderboard builder and write the
leaderboard under a season-specific path. Ensure the leaderboard and report
read the same records (ranked-only) and use the same median implementation
(`runner/stats.ts`).

## INT-15 — `MAX_ROUNDS_PER_DAY` and `SEASON_HORIZON_DAYS` are unused or stale

**Severity: Low**

- `MAX_ROUNDS_PER_DAY = 16` (`engine/clock.ts:52`) is re-exported but never
  read; the actual budget is 13 interactive rounds. It is a trap for future
  callers.
- `SEASON_HORIZON_DAYS = 365` (`season/manager.ts:6`) is re-exported but not
  used; season defaults to one day.

Either wire them into validation/defaulting or remove them from the public
surface by replacing their consumers with the canonical constants in
`core/calendar.ts`. Keep the values correct even if they remain as
compatibility exports.
