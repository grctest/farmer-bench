# Code Smells and Technical Debt

This document covers structural anti-patterns, coupling, duplication, naming drift, and SOLID/DRY/KISS concerns. Benchmark-specific correctness and data-collection issues are in [benchmark_improvements.md](./benchmark_improvements.md); runtime cost issues are in [performance_concurrency.md](./performance_concurrency.md).

Severity legend: **High** changes behavior/evidence or can break normal runs; **Medium** affects maintainability or a supported configuration; **Low** is local quality.

---

## CS-01 — God modules and ratcheted god functions

**Severity: Medium** (High for review risk on `dispatcher.ts`, `results.ts`, `run-store.ts`, `session.ts`)

### Evidence

The repository enforces a 1,500-line file cap and an 800-line function cap, but the cap is already saturated and several functions are explicitly exempted:

- `scripts/check-function-length.ts` exceptions:
  - `providers/session.ts:runProviderDay` — 650 lines allowed
  - `persistence/run-store.ts:openRunStore` — 520 lines allowed
  - `tools/livestock/registry-livestock.ts:manageLivestock` — 1,150 lines allowed
  - `tools/livestock/registry-livestock-husbandry.ts:manageLivestockHusbandry` — 1,100 lines allowed
  - `tools/livestock/registry-livestock-followups.ts:manageLivestockFollowups` — 950 lines allowed
- Largest files: `tools/registry/finance.ts` 1,496; `runner/dispatcher.ts` 1,490; `runner/results.ts` 1,403; `persistence/run-store.ts` 1,374; `providers/session.ts` 1,346; `tools/registry/observe.ts` 1,320.
- `runner/dispatcher.ts:983-1388` contains `invokeTool`/`invokeToolInternal`/`invokeToolCore`: idempotency, schema validation, phase budgets, bankruptcy guards, reflection bookkeeping, transcript recording, batch rollback, and persistence all meet inside one call graph.
- `runner/results.ts` combines TypeBox schemas, Ajv validators, result-card IO, provenance, leaderboard construction, reports, NAV audits, and artifact redaction.
- `persistence/run-store.ts` combines schema migrations, SQL statement preparation, snapshot serialization, ledger/event settling, pruning, transcript storage, and inference-request telemetry.

### Why it matters

- A single change to a scoring field, a tool result code, or a phase rule requires editing a file that also owns unrelated concerns.
- The functions are hard to test at their real boundaries; tests must build a full `FarmState`, session, and store even for one rule.
- Large switch-like handlers hide missing cases; the function-size exceptions convert a quality gate into a list of accepted debt.

### Recommended refactor shape (no behavior change)

Split along stable seams, not arbitrary line counts:

```text
runner/dispatcher.ts
  tool-invocation.ts      // validate, normalize, invoke, classify, idempotency
  phase-transitions.ts    // end_phase/end_day/sleep/reflection transitions
  reflection.ts           // eligibility and revision tracking
  batch.ts                // atomic batch + rollback
  telemetry.ts            // operator telemetry projection

runner/results.ts
  result-schema.ts        // TypeBox + Ajv only
  result-records.ts       // create/validate/seal/compare
  leaderboard.ts          // build/validate/export
  run-report.ts           // report + NAV audit

persistence/run-store.ts
  migrations.ts
  snapshot-repository.ts
  transcript-repository.ts
  inference-repository.ts
```

A minimal extraction can start with the pure helpers that already have no mutable session dependency, for example the result-code classification and validation prelude:

```ts
// before: repeated inline in invokeToolCore
if (!hasValidArgShape(args)) { /* build rejected envelope */ }
const validatedArgs = validateToolArgs(tool, args ?? {});
if (!validatedArgs.ok) { /* build rejected envelope */ }
```

```ts
// after: one pure function that returns either a rejection or normalized args
type PreparedInvocation =
  | { readonly ok: true; readonly args: Record<string, unknown> }
  | { readonly ok: false; readonly code: string; readonly data: unknown };

function prepareInvocation(tool: ToolDefinition, args: unknown): PreparedInvocation {
  if (!hasValidArgShape(args)) {
    return { ok: false, code: 'VALIDATION_ERROR', data: { tool: tool.name, issues: [{ path: '/', message: 'tool args must be a JSON object' }] } };
  }
  const validated = validateToolArgs(tool, args ?? {});
  if (!validated.ok) {
    return { ok: false, code: 'VALIDATION_ERROR', data: { tool: tool.name, issues: validated.issues } };
  }
  return { ok: true, args: normalizeToolArgKeys(args) as Record<string, unknown> };
}
```

The dispatcher then charges rounds and records envelopes in one place, and the pure preparation is directly testable.

---

## CS-02 — Two execution paths with divergent behavior

**Severity: High**

### Evidence

`ScriptedExecutionPath` supports `'direct' | 'dispatcher'` (`runner/scripted.ts:41-42`) and lifecycle drivers expose it (`runner/lifecycle-drivers.ts:518-519`, `:804-809`). The direct path calls `invokeToolCore` and returns a reduced object:

```ts
// runner/scripted.ts:895-910
export function invokeDirectTool(session, name, args) {
  const result = invokeToolCore(session, name, args, undefined, true);
  const projected = observationWithSessionContext(session, name, result.data);
  return { ok: result.ok, code: result.code, ...(projected === undefined ? {} : { data: projected }) };
}
```

The dispatcher path additionally performs:

- `closePhaseAtRoundLimit` after every call (`runner/dispatcher.ts:982-1004`)
- transcript recording and bounded result payloads (`:1028-1031`)
- idempotency cache insertion (`:1039`)
- envelope construction with `availableTools`, `stateHash`, `navCents`, and round metadata

The direct path therefore omits:

- the automatic phase close at round budget (`ROUND_BUDGET_EXHAUSTED` instead of a closed phase),
- transcript evidence for the direct run (the README says transcripts are a dispatcher feature, but parity is claimed for rules),
- the `boundToolResultData` 512 KiB guard (`runner/dispatcher-transcript.ts:87-103`).

There is also a dead duplicate of the dispatcher sleep implementation:

- `runner/scripted.ts:813-893` defines `_advanceDirectSleep`, but `grep` finds no caller.
- The direct path still gets sleep behavior through the shared `invokeToolCore` branch (`runner/dispatcher.ts:1331-1357`), which calls the dispatcher implementation. The underscore function is therefore both uninvoked and redundant.

### Why it matters

Benchmark comparisons between `direct` and `dispatcher` paths are described as equivalent, but the direct path has different round accounting and evidence. A model-driven run cannot use `direct`, but scripted calibration and regression runs can, so a driver score can differ from the same actions through the public tool path in ways the runner does not record.

### Recommended fix

Extract one finalisation function used by both paths:

```ts
interface FinalizeOptions {
  readonly recordTranscript: boolean;
  readonly enforcePhaseClose: boolean;
  readonly boundPayload: boolean;
}

function finalizeToolCall(session: ToolSession, result: ToolInvocationResult, options: FinalizeOptions): ToolEnvelope {
  const projected = observationWithSessionContext(session, result.toolName, result.data);
  const data = options.boundPayload ? boundToolResultData(projected) : projected;
  if (options.recordTranscript) recordTranscriptEntry(session, entryFor(session, result));
  if (options.enforcePhaseClose) { /* closePhaseAtRoundLimit + envelopeAfterBudgetClosure */ }
  return envelopeFor(session, result, data);
}
```

The direct path can pass `recordTranscript: true` too; transcripts are cheap relative to engine work and are useful evidence. If a policy decision keeps direct runs transcript-free, record that fact in the manifest and in `DriverResult.executionPath`.

For sleep, replace `_advanceDirectSleep` with a call to the shared `advanceSleepDays` (or move `advanceSleepDays` into `runner/phase-controller.ts` and have both paths call it). Keep the parity test and add a sleep-parity test.

---

## CS-03 — Duplicated low-level helpers

**Severity: Medium**

### Evidence

The same defensive helpers are reimplemented in multiple layers:

| Helper | Locations |
|---|---|
| `asRecord` / `asRecordValue` | `providers/openrouter.ts:205`, `providers/ollama.ts:186`, `providers/session.ts:509`, `tools/registry-types.ts:109`, `engine/market-system.ts:73` |
| `numeric` (finite number or undefined) | `providers/openrouter.ts:224`, `providers/ollama.ts:193` |
| `parseArguments` (JSON string fallback) | `providers/openrouter.ts:272`, `providers/ollama.ts:222` |
| `normalizeToolCalls` | `providers/openrouter.ts:250`, `providers/ollama.ts:200` (same shape, different precedence order) |
| `isErrnoException` | `persistence/archive.ts:546`, `persistence/run-directory.ts:278`, `runner/results.ts:1280` |
| Schema error formatting | `runner/results.ts:1260`, `settings.ts:122-129`, `runner/conduct.ts:108-116`, `season/manifests.ts` |
| Median | `runner/stats.ts:12` and a separate `medianElapsed` in `validity/performance.ts:112` (different rounding policy, possibly intentional) |

### Why it matters

The provider duplication is already drifting: OpenRouter reads `message.toolCalls ?? message.tool_calls`; Ollama reads `message.tool_calls ?? message.toolCalls` and prefers `fn.arguments` before `call.args`, while OpenRouter prefers `call.args` before `fn.arguments`. These are subtly different normalization rules for the same contract. A new provider copied from one adapter will inherit whichever precedence was in that file.

`isErrnoException` duplication is less risky but repeats the same unsound narrowing (`'code' in error` without checking `Error` shape in some variants); centralizing it makes behavior consistent.

### Recommended consolidation

```ts
// core/unknown.ts
export function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

export function parseJsonArguments(value: unknown): unknown {
  if (typeof value !== 'string') return value ?? {};
  try { return JSON.parse(value); } catch { return value; }
}
```

```ts
// core/fs-errors.ts
export function isErrnoException(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && typeof (error as { code?: unknown }).code === 'string';
}
```

Keep provider-specific response mapping in the adapters; share only the value-shape utilities and one `normalizeProviderToolCalls` function with a documented precedence. Do not remove either adapter's fallback cases; unify them behind the shared function.

---

## CS-04 — Process-global mutable caches and trackers

**Severity: High** (one unbounded map; one process-wide cache)

### Evidence

`runner/dispatcher.ts:374-399`:

```ts
const CONTENT_REVISIONS = new Map<string, number>();
const OBJECT_REVISIONS = new WeakMap<object, number>();
let nextContentRevision = 1;

function collectionRevision(value: unknown): number {
  ...
  const content = canonicalStringifyCached(value);
  let revision = CONTENT_REVISIONS.get(content);
  ...
  CONTENT_REVISIONS.set(content, revision);
  ...
}
```

- `OBJECT_REVISIONS` is fine (weak, identity-scoped).
- `CONTENT_REVISIONS` is **unbounded and process-global**. Every changed ledger/event/work-order collection in every run adds a canonical string key. Long seasons and concurrent attempts share the map.
- `recordReflectionActivity` (`runner/dispatcher.ts:431-468`) calls `serializedValueChanged` on events, work orders, term loans, contracts, obligations, and postings after most tool calls. The canonical strings can be large (work-order arrays, posting arrays).
- `hasNonRoutinePosting` (`:417-429`) allocates a `Set` of every previous posting id and scans every next posting on each call: O(postings) per tool call, before the revision cache is consulted.

Other globals:

- `globalRollupCache` (`engine/spatial/parallel/rollup-cache.ts:159`) is a single process-wide cache; `rollupCacheStats` is reported on every session (`runner/dispatcher.ts:535`) even in multi-run seasons.
- `SYSTEM_SET_CACHE` (`engine/facade.ts:30-33`) is a bounded map (16 entries) but clears wholesale when full; acceptable, but it is another global whose keys must include all behavior-affecting config.
- `lastStats` in `engine/spatial/grid-tick.ts:148-156` is a module-global diagnostic for the last grid tick, so concurrent sessions overwrite each other's diagnostics.
- `OBSERVATION_BODY_CACHE` (`providers/session.ts:256`) is a `WeakMap` keyed by state, so it dies with the state object; this one is sound.

### Why it matters

The revision map is a memory leak proportional to total canonicalized state content across the process lifetime. Because benchmark runs are long-horizon and seasons run attempts concurrently, this is exactly the workload where it grows without bound. The posting scan is also a hidden quadratic: a year of postings times every agent action.

### Recommended fix

Keep the identity weak map, remove content strings from the global map, and make revision tracking per session:

```ts
interface ReflectionTracker {
  nextRevision: number;
  readonly objectRevisions: WeakMap<object, number>;
  lastPostingCount: number;
  lastEventCount: number;
}

function collectionRevision(tracker: ReflectionTracker, value: unknown): number {
  if (value === null || typeof value !== 'object') return 0;
  const cached = tracker.objectRevisions.get(value);
  if (cached !== undefined) return cached;
  const revision = tracker.nextRevision++;
  tracker.objectRevisions.set(value, revision);
  return revision;
}

function hasNonRoutinePosting(previous: FarmState, next: FarmState, tracker: ReflectionTracker): boolean {
  if (previous.ledger.postings === next.ledger.postings) return false;
  // Postings are append-only: inspect only the new suffix.
  const start = Math.max(0, Math.min(tracker.lastPostingCount, previous.ledger.postings.length));
  return next.ledger.postings.slice(start).some(
    (posting) => !ROUTINE_POSTING_PREFIXES.some((prefix) => posting.memo.startsWith(prefix)),
  );
}
```

If content-based equality is required (rather than identity), use a bounded LRU or a per-run map cleared at run end; never a process-global `Map<string, number>` keyed by full serialized state.

---

## CS-05 — Layering inversion and an application service that knows everything

**Severity: Medium**

### Evidence

- `persistence/run-manager.ts` imports `runner/results.ts` for result-card creation and schema (`:5-11`).
- `runner/results.ts` imports `persistence/atomic-write.ts` and `persistence/run-directory.ts` (`:22-27`).
- `persistence/run-store.ts` imports `engine/scoring.ts` and `engine/state/types.ts` (`:10-13`).
- `season/orchestration.ts` imports catalog, engine, persistence, providers, runner, and season modules in one 1,105-line service (`:1-63`), then also owns preflight, provenance, archive writing, scoring, conduct, stewardship, and manifest construction.

The architecture gate only checks that `engine/` does not import outer layers (`scripts/check-architecture.ts`). There is no gate preventing `persistence` ↔ `runner` cycles or `season` from absorbing every layer.

### Why it matters

- `results.ts` is simultaneously a protocol contract, a filesystem adapter, and a ranking engine. Persistence needs the contract, but importing it creates a cycle and makes persistence tests depend on runner-side Ajv schemas.
- `season/orchestration.ts` is hard to test without providers, disk, and a full catalog. Its failure paths (preflight, abort, harness recovery) are exactly where the benchmark has correctness gaps.
- Any future replacement of the store (e.g. a remote archive) or result format requires edits across layers.

### Recommended direction

Introduce narrow ports and keep the contracts in a dependency-neutral module:

```text
contracts/run-result.ts     // RunResultRecord types + validation hooks
persistence/result-writer.ts // implements ResultWriter port
runner/result-factory.ts     // builds records from scored attempts
season/attempt-executor.ts   // one attempt: provider -> score -> evidence
season/attempt-store.ts      // incremental manifest/evidence persistence
season/orchestrator.ts       // scheduling, abort, retry, final seal
```

For example, `finishManagedRun` should depend on a `ResultPublisher` interface rather than importing `runner/results.ts`:

```ts
export interface ResultPublisher {
  publish(input: {
    readonly identity: RunResultIdentity;
    readonly score: FarmScoreBreakdown;
    readonly usage?: RunUsage;
    readonly conduct?: ConductProfile;
    readonly stewardship?: StewardshipReport;
    readonly provenance?: ResultProvenance;
  }): Promise<RunResultRecord>;
}
```

This also creates the natural place to fix BI-03 without widening `finishManagedRun`'s positional arguments.

---

## CS-06 — Naming and semantic drift

**Severity: Medium** (some names are contract-level and must be preserved for compatibility)

| Inconsistency | Locations | Consequence |
|---|---|---|
| British `labour` vs American `labor` | `engine/labour-management.ts`, `engine/labor-system.ts`, `engine/labor.ts`; ledger account `labor`; tool domain `labor` | Search and navigation friction; easy to reference the wrong module. |
| `fertilise_field` vs `fertilizer` | tool name `fertilise_field`; product/account `fertilizer`; engine files `fertilizer.ts` | Agents see one spelling, engine uses another. |
| `transcriptRounds` is not rounds | `season/orchestration.ts:873`; `runner/narrative.ts:80`; `runner/persistence` | Counts transcript entries, including retries, overflow, and failure entries. Reporting it as rounds overstates/undercounts actual provider rounds. |
| `maxObservationChars` is a whole-prompt budget | `providers/session.ts:63-76`, `:416-419` | The name implies only observation size; it is reduced by tool-schema and output reserve and includes the scaffold. |
| `latencyMs` is provider-only | `providers/types.ts:36`; orchestration sum `:840-842` | Readers assume end-to-end attempt latency; engine/tool/persistence time is excluded. |
| `provider: "harness"` | `season/orchestration.ts:230`, `:298` | Replaces the actual provider identity for harness failures, so audit rows cannot be grouped with the model's real runs. |
| `bundleHash` is a terminal state hash | `season/orchestration.ts:670-690` | Provenance field name suggests an archive/bundle digest. |
| `rounds` vs `transcript` vs `phases` | `runner/narrative.ts:59`, `:80`; `season/reports.ts:188` | Three different units are reported under similar labels. |
| `moisturePct`/`soilWaterMm`/`waterReserveL` | engine and observation types | Mixed units require careful reading; no unit suffix in some derived fields. |
| `bees` vs `apiary` | `tools/livestock/bees.ts`, `catalog/apiary.ts`, `engine/bees.ts` | Domain naming differs between tool and catalog layers. |
| `choresOk` / `choresRejected` | `runner/lifecycle-drivers.ts:687-689`; `:815-821`; `:1100-1108` | Scripted drivers count harvested/collected lots, phase loops count every successful tool call, and crops-only counts phase advances too. The same field means different things per driver. Define `toolCallsSucceeded`, `harvestsCompleted`, and `actionsRejected` separately. |

### Recommendation

Create a short `docs`-independent glossary in code comments or a `contracts/naming.ts` file that defines each metric precisely. Preserve existing wire names (tool names, JSON fields, ledger accounts) for compatibility, and add aliases/renames only in a versioned contract change. Do not silently rename persisted fields; that would break archives and golden tests.

For metrics, rename in new output and keep old fields as deprecated aliases:

```ts
interface AttemptMetrics {
  readonly providerRounds: number;       // distinct (day, phase, round) attempts
  readonly providerRequests: number;     // includes retries
  readonly transcriptEntries: number;    // one per response/failure envelope
  readonly providerLatencyMs: number;    // sum of adapter-reported latency
  readonly wallClockMs: number;          // monotonic end-to-end attempt time
  readonly engineMs: number;
  readonly persistenceMs: number;
}
```

---

## CS-07 — Stringly typed tool protocol and schema drift

**Severity: Medium** (High for agent-facing robustness)

### Evidence

- `tools/tool-codes.ts:33` defines `ToolResultCode = CanonicalToolErrorCode | (string & {})`; the result inventory (`TOOL_RESULT_CODES`, `:62-262`) contains hundreds of free-form codes. `isKnownToolCode` is a runtime set check; callers still branch on strings.
- `tools/registry.ts:126-161` creates a fallback schema from **all** tool argument keys with empty `{}` property schemas. `tool-validation.ts:41-47` explicitly skips validation for `inputSchemaGenerated === true`. Generated tools therefore advertise a closed schema but accept almost anything at dispatch.
- `runner/dispatcher.ts:1204-1214` validates raw args, then `:1267` normalizes snake_case aliases at handler invocation. A snake_case alias can fail a closed schema before it is mirrored to camelCase.
- `tools/registry.ts:164-208` adds `allOf`/`anyOf` required alternatives for a small set of high-value tools; other tools rely on handler-level fallbacks.

### Why it matters

The boundary is strongest where schemas are hand-written and weakest where tools were generated. That is the opposite of the risk profile: generated tools are the majority and are most likely to drift.

Alias validation order is a concrete integration risk:

```ts
// current order
const validated = validateToolArgs(tool, args); // may reject snake_case against a camelCase schema
...
result = tool.invoke(state, normalizeToolArgKeys(args), context);
```

### Recommended fix

1. Normalize first, validate against the canonical schema, then invoke:

```ts
const normalized = normalizeToolArgKeys(args);
if (!hasValidArgShape(normalized)) { /* VALIDATION_ERROR */ }
const validated = validateToolArgs(tool, normalized);
if (!validated.ok) { /* VALIDATION_ERROR with issues */ }
result = tool.invoke(state, normalized as Record<string, unknown>, context);
```

2. Replace the permissive generated schema with a typed, closed per-tool schema incrementally. Keep the fallback for compatibility but mark it explicitly as `validationMode: 'permissive'` and surface that in `toolViews()`/telemetry so benchmark reports know which tools were unvalidated.
3. Derive a typed `ToolResultCode` union from the canonical list and use exhaustiveness checks for status mapping. Keep legacy codes as aliases, but have `canonicalToolCode` return the canonical value at the boundary.

Before/after for the status mapping:

```ts
// before: any unknown code becomes 'error' silently
return BOUNDARY_RESULT_CODES.has(code) || CANONICAL.includes(code) ? 'rejected' : 'error';

// after: unknown codes are recorded as telemetry and rejected as harness evidence
if (!isKnownToolCode(code)) {
  return { status: 'error', code: 'HARNESS_ERROR', detail: `unregistered tool code: ${code}` };
}
```

This turns a silent mismatch into an auditable event instead of a generic agent failure.

---

## CS-08 — Unwired features and dead integration seams

**Severity: High for realism/replay; Medium elsewhere**

Several implemented capabilities have no production caller. Per the audit request, these should be wired or consolidated, not removed:

| Capability | Evidence | Recommended wiring |
|---|---|---|
| `snapshotFieldGrid` / `restoreFieldGrid` | `engine/spatial/grid-tick.ts:877-934`; only tests call them | Persist grid records with phase snapshots; restore into `createSession`/`restoreRun` for realism replay. See [integration_gaps.md](./integration_gaps.md). |
| `cachedZoneMean` / `cachedFieldRollup` | `engine/spatial/parallel/rollup-cache.ts:110-151`; no non-test caller | Use in zone observation/soil-test/scouting readers, or remove from the "cache" claim in docs only after replacing with an equivalent. Add run identity to keys. |
| `preflightProvider` | `providers/preflight.ts:50`; no production caller | Single preflight service for season and models CLI. |
| Season archive/replacement/closure helpers | `season/manager.ts:159-293`, `:329-386`; no CLI caller | Wire same-seed harness replacement and `assertSeasonCloseable` into a resume/close command. |
| Terminal settlement | `engine/scoring.ts:494-661`; only tests/public API | Use in a versioned scoring mode or an auxiliary report; do not silently replace the current score without a comparability break. |
| `_advanceDirectSleep` | `runner/scripted.ts:819-893`; no caller | Consolidate with dispatcher sleep; see CS-02. |
| `nightCloseShardedInline` / threaded pool | `engine/spatial/parallel/pool.ts`; threaded fan-out only in `scripts/` | Wire into the benchmark harness, not the canonical tick, unless determinism and parity are proven. |

A full table with impact and wiring plans is in [integration_gaps.md](./integration_gaps.md).

---

## CS-09 — Comment and docstring noise

**Severity: Low**

The source contains many comments of the form:

- `/** Structured tool session exchanged between dispatcher callers. */`
- `/** Max rounds for phase. */`
- `/** With current round metadata. */`
- `/** Rejected tool envelope. */`

These repeat the identifier and do not state an invariant, contract, or reason. They make real comments harder to find and inflate files.

This audit does **not** recommend removing comments. Recommended practice is to rewrite comments to be specific:

```ts
// before
/** Clear run scratchpad. */
function clearRunScratchpad(run: FarmRun): FarmRun { ... }

// after
/** Clears the agent scratchpad at day close. The scratchpad is the only
 * memory section that is day-scoped; sections, archive, and lessons survive. */
function clearRunScratchpad(run: FarmRun): FarmRun { ... }
```

Focus on comments in `runner/`, `persistence/`, and `engine/spatial/` where invariants are non-obvious.

---

## CS-10 — Quality gates encode accepted debt

**Severity: Medium**

- File gate: 1,500 lines. Files at 1,496 lines pass with only four lines of headroom; most non-trivial additions push them over.
- Function gate: 800 lines by default, with exceptions up to 1,150. A function is allowed to be larger than most complete modules in other projects.
- `check-orphan-modules` detects only module importers, not unused exported functions; that is why `snapshotFieldGrid` and the rollup readers pass while being test-only.
- `check` does not run coverage thresholds or benchmark-specific regression tests (long horizon, retention, concurrency).

### Recommendation

- Ratchet the file cap down gradually (1,500 → 1,000 → 800) after splitting the largest modules.
- Make function exceptions expire: store an owner, reason, and target date; fail when the date passes.
- Add an exported-symbol usage check that distinguishes tests from production, and an explicit allowlist for public API functions that are intentionally external-only.
- Add local benchmark regression tests under `tests/golden` or `tests/bench` for the scoring/horizon/retention cases in this audit. No CI system is required; the existing `bun run check` can invoke them.

---

## SOLID / DRY / KISS summary

| Principle | Assessment | Main evidence |
|---|---|---|
| **S**ingle responsibility | Partial | `results.ts`, `run-store.ts`, `dispatcher.ts`, and `session.ts` each own several reasons to change. Engine domain modules are generally well scoped. |
| **O**pen/closed | Partial | Tool result codes and phase/tool tables are stringly typed; new tools often require edits in registry order, schema fallback tables, and tests. |
| **L**iskov substitution | Good | Provider adapters share a narrow interface; scripted/mock/openrouter/ollama implement it consistently, though response normalization differs. |
| **I**nterface segregation | Partial | `RunStore` is a large interface containing writer, reader, transcript, inference, and migration operations; `RunStoreReader` helps but writer vs reader vs scorer are not separated as ports. |
| **D**ependency inversion | Weak at persistence/runner/season | `persistence` imports `runner/results`; `runner/results` imports `persistence`; season imports concrete adapters and stores. |
| **DRY** | Partial | Core canonical/RNG/scoring are centralized well; provider parsing, fs error narrowing, schema errors, and metric naming are duplicated. |
| **KISS** | Mixed | Deterministic engine is simple in concept but tool/season layers add many optional flags (`difficulty`, `ruleset`, `observability`, `perturbation`, `executionPath`, `snapshotMode`, `stance`) that are threaded through multiple objects. A single execution-context value object would reduce parameter plumbing. |

### Suggested execution-context value object

Instead of threading independent flags through `createRun`, `createSession`, `ProviderDayOptions`, `OrchestrationOptions`, and `AttemptManifest`:

```ts
interface RunExecutionContext {
  readonly seed: string;
  readonly rulesetId: RulesetId;
  readonly spatial: SpatialConfig;
  readonly livestockDetail: LivestockDetail;
  readonly difficulty: DifficultyTier;
  readonly observability: ObservabilityLevel;
  readonly perturbation: PerturbationProfileId;
  readonly stance: Stance;
  readonly executionPath: 'direct' | 'dispatcher';
  readonly inspectionProbability: number;
}
```

This is not a request to remove any mode; it makes every mode explicit and prevents a caller from forgetting one label when assembling a manifest or provenance record.
