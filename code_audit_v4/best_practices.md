# Coding Best Practices and Standards

This document evaluates language idioms, modern TypeScript/Bun usage, modularization, separation of concerns, testing, documentation, and operational standards. It records what is healthy before listing improvements.

Severity legend: **High** affects correctness/maintainability broadly; **Medium** affects a meaningful area; **Low** is local.

---

## 1. Health check: what the codebase does well

| Area | Evidence | Assessment |
|---|---|---|
| Strict TypeScript | `tsconfig.json`: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, `erasableSyntaxOnly` | Excellent |
| Lint policy | `biome.json`: recommended preset, `noExplicitAny: error`, `useImportType: error` | Strong; `tsc --noEmit` and `biome check src` both pass |
| Determinism | `core/rng.ts` uses stateless seed-addressed BLAKE2b draws with explicit stream names; canonical JSON forbids non-finite/unsafe numbers | Excellent |
| State immutability | Engine systems return new state; `structuredClone` used at restore boundaries; snapshots are identity-cached | Good, with a class-clone caveat (EH-02) |
| Schema validation | Catalog TypeBox + shared Ajv; tool input schemas; persisted result schemas; season manifests | Good, uneven in generated tool schemas |
| Architecture boundary | `scripts/check-architecture.ts` forbids engine imports of tools/providers/runner/persistence | Good direction; only one direction is enforced |
| Error taxonomy | `core/errors.ts` and `providers/types.ts` distinguish validation, domain rejection, harness fault, and provider failure | Excellent intent; boundary gaps remain |
| Filesystem safety | Atomic writes, exclusive create via `link`, path traversal checks, run locks, archive symlink checks, bounded bundle reads | Excellent |
| Evidence integrity | Canonical state hashes, archive root hashes, provenance fingerprints, sealed result records | Good foundation; publication path has gaps |
| Testing | 312 test files, 79,430 lines, golden and contract suites, property-based dependency (`fast-check`) available | Large and serious; long-horizon/concurrency cases missing |

The rest of this document focuses on improvements that preserve the existing design.

---

## 2. Language and ecosystem idioms

### 2.1 TypeScript

**What is good**

- Explicit `.ts` import extensions with `allowImportingTsExtensions`, matching Bun's runtime.
- `import type` enforced; `verbatimModuleSyntax` prevents accidental runtime imports of types.
- `erasableSyntaxOnly` rules out enums/namespaces that complicate transpilation.
- Discriminated unions used for tool sessions, provider errors, and result codes.
- `satisfies` used for lock records and settings.

**Gaps**

- **Stringly typed tool protocol.** `ToolResultCode = CanonicalToolErrorCode | (string & {})` (`tools/tool-codes.ts:33`) gives up exhaustiveness. For hundreds of codes, a typed union plus a runtime inventory is more maintainable.
- **Positional optional parameters.** `createRunResultRecord(identity, score, conduct?, stewardship?, usage?, excluded?, failureClass?, provenance?)` (`runner/results.ts:358-367`) is easy to mis-order as it grows. Replace with an options object; this is also the cleanest way to fix BI-03.
- **Overloaded positional prompt API.** `buildDayPrompt(session, round, maxObservationChars, stance, transcriptOrOptions, maybeOptions)` uses `Array.isArray` to distinguish old/new call shapes (`providers/session.ts:328-338`). Use a single options object or overload signatures; the runtime branch is a compatibility shim that should be documented as such.
- **Mutable public fields on sessions.** `ToolSession` exposes mutable fields (`run`, `roundsUsed`, `reflectionPhase`, `idempotency`, etc.). This is intentional for performance, but the mutation surface is large. Group mutable accounting into a `SessionState` object and expose narrow methods (`chargeRound`, `resetPhase`, `recordFault`) to prevent accidental cross-writes.
- **`as unknown as` escape hatches.** 72 occurrences, concentrated in public/sealed result conversion and Ajv compilation. Some are necessary (Ajv's compiled function type), but `verifySealedRunResultRecord` returning a v1 type is a type-level lie that hides schema version semantics (`runner/results.ts:399`). Use a discriminated `AnyRunResultRecord` or an explicit v1/v2 union.
- **`process.exitCode` at top level.** `cli.ts:216-218` sets it after awaiting `runCli`; an unhandled rejection from a command bypasses the intended error contract. Add a `try/catch` boundary (EH-09).

### 2.2 Bun / Node APIs

- Bun-specific APIs (`bun:sqlite`, `Bun.file`, `Bun.Archive`, `Bun.Glob`) are used deliberately and the engine architecture gate keeps `node:`/`bun:` imports out of `engine/`.
- Dynamic `import()` is used to keep `bun:sqlite` off the CLI startup path (`cli/with-single-run.ts:38-43`) and to lazily load season commands. This is appropriate.
- `node:crypto` is used for SHA-256 in `core/canonical.ts`? No: canonical uses `@noble/hashes`; archive uses `node:crypto` streaming. Both are consistent with their contexts.
- **Missing `AbortSignal` in provider discovery.** `ProviderAdapter.listModels`/`preflight` are unbounded (BI-09/EH-06). This is the main modern-async gap.
- **Wall-clock vs monotonic time.** Adapters use `Date.now()` for latency (`providers/openrouter.ts:98`, `:147`; `providers/ollama.ts:69`, `:123`); performance-sensitive code uses `performance.now()`. Standardize on `performance.now()` for durations.
- **Streaming claims not implemented.** Archive comments say BunFile blobs stream (`persistence/archive.ts:255-257`), but `collectBundleFiles` reads every file into memory (`:437`). Either implement streaming or correct the comment; do not leave a false performance claim.

### 2.3 Error and async idioms

- `Promise.all` is used for catalog loading and season workers; `Promise.allSettled` is not used, but the worker function catches per-attempt errors. This is acceptable.
- `for await` is used for readline and file streams (`runner/play.ts:304-313`; `persistence/archive.ts:71-73`).
- Optional properties use conditional spreads throughout, which is verbose but correct under `exactOptionalPropertyTypes`. A small `defined()` helper would reduce noise:

```ts
export function defined<T>(value: T | undefined): value is T {
  return value !== undefined;
}

// before
...(options.observability === undefined ? {} : { observability: options.observability }),

// after
...(defined(options.observability) ? { observability: options.observability } : {}),
```

Do not replace conditional spreads where the distinction between "absent" and "undefined" matters for JSON schema output; this helper is for internal option objects only.

---

## 3. Modularization and separation of concerns

### 3.1 Layer map

```text
core/        primitives (RNG, canonical JSON, money, units, errors)
catalog/     schema definitions + validated data + loader
engine/      deterministic simulation, no outer dependencies
providers/   LLM transport adapters + prompt/day loop
runner/      benchmark control plane: dispatcher, results, scenario drivers
season/      matrix orchestration, manifests, reports, human baselines
persistence/ SQLite, atomic writes, run locks, archives
tools/       agent-facing tool registry and handlers
validity/    exploit/metamorphic/calibration/performance evidence
cli/         command parsing and operator output
```

The conceptual layering is sound. The issues are local inversions, not a missing architecture.

### 3.2 Inversions and hotspots

| Hotspot | Severity | Problem | Recommendation |
|---|---|---|---|
| `runner/results.ts` ↔ `persistence/run-manager.ts` | Medium | Bidirectional import: persistence needs result records; results needs atomic writes/paths | Move the result contract to `contracts/run-result.ts`; persistence implements a writer port |
| `season/orchestration.ts` | High | Owns scheduling, preflight, provider execution, scoring, conduct, stewardship, provenance, archive writing, and manifest assembly | Split into `attempt-executor`, `attempt-store`, and `season-orchestrator`; keep one public `orchestrateSeason` facade |
| `runner/dispatcher.ts` | High | Tool invocation, phase transition, reflection, sleep, telemetry, and persistence commit in one module | Split along the seams in CS-01 |
| `persistence/run-store.ts` | High | Migrations + repository + snapshot serialization + retention + transcript + inference telemetry | Split repositories; keep a thin `RunStore` facade |
| `tools/registry.ts` | Medium | Static registry aggregation + fallback schema generation + provider schema cache + required-arg hardening | Separate schema generation from registry order; make schema generation testable per tool |
| `runner/observe.ts` | Medium | Builds observation + scans ledger/history + resolves calendar + formats dates | Extract a `DayHistoryReader` and a `NavForObservation` input; keep `buildObservation` a projection function |

### 3.3 A concrete dependency-inversion example

**Before**

```ts
// persistence/run-manager.ts
import { createRunResultRecord, writeRunResultRecord } from '../runner/results.ts';

export async function finishManagedRun(options, run, seasonId, provenance) {
  const score = finishRun(run.store, run.identity.runId);
  const record = createRunResultRecord({ ...run.identity, seasonId }, score, ..., provenance);
  await writeRunResultRecord(options.dataDir, record);
  return record;
}
```

**After**

```ts
// contracts/result-publisher.ts
export interface ResultPublisher {
  publish(input: ResultPublicationInput): Promise<RunResultRecord>;
}

// persistence/run-manager.ts
export async function finishManagedRun(
  options: RunManagerOptions,
  run: OpenedRun,
  seasonId: string,
  publisher: ResultPublisher,
  evidence: AttemptEvidence,
): Promise<RunResultRecord> {
  const score = finishRun(run.store, run.identity.runId);
  return publisher.publish({ identity: { ...run.identity, seasonId }, score, ...evidence });
}
```

`runner` provides the publisher implementation; `persistence` no longer imports runner schemas. Tests can use an in-memory publisher without touching the filesystem.

---

## 4. Testing standards

### 4.1 Current strengths

- Large unit/integration suite, including golden hashes and contract tests.
- Determinism is tested via double-run hash equality (`validity/nightly-harness.ts:176-220`).
- Archive/bundle security has dedicated tests (symlinks, traversal, limits).
- Tool registry and result schemas are validated.
- `fast-check` is available for property tests.

### 4.2 Gaps to close

| Gap | Severity | Recommended test |
|---|---|---|
| Long-horizon scoring with retained snapshots | High | 3-year run, retention 730, opening NAV equality (BI-01) |
| Sleep/horizon overrun | High | 30-day sleep with 365-day attempt (BI-02) |
| Grid batch rollback | High | Failed batch then grid tick; no prototype loss (EH-02) |
| Season abort/crash/resume | High | Progress log replay and interrupted attempts (BI-06/EH-03) |
| Manifest/card score reconciliation | High | Same attempt, two artifacts, canonical equality |
| Provider truncation | Medium | `finishReason: "length"` survives in transcript and manifest |
| Context overflow | High | Exact boundary, deterministic trim order, harness classification |
| Concurrent realism runs | Medium | Per-session rollup cache/grid world isolation |
| Archive memory | Medium | Large DB export under a heap cap |
| Telemetry after transcript cap | Medium | Counters vs persisted rows (PF-09) |

### 4.3 Test structure recommendation

```text
tests/
  unit/              # existing
  golden/            # existing deterministic hashes
  benchmark/
    scoring-long-horizon.test.ts
    horizon-sleep.test.ts
    season-resume.test.ts
    provider-evidence.test.ts
    realism-batch-rollback.test.ts
    concurrency-isolation.test.ts
```

These are ordinary `bun test` files; no CI system is introduced. Add them to the existing `check` script or a `check:benchmark` script so local verification is one command.

### 4.4 Property tests

Use `fast-check` for invariants that should hold for arbitrary valid states:

- `scoreFarmRun` opening + profit identity for random opening/terminal states.
- `canonicalStringify` round-trip equality for random acyclic records.
- `median` monotonicity and permutation invariance.
- `normalizeToolArgKeys` idempotence.
- `pruneSnapshots` never removes rows newer than the retention window and preserves an immutable opening (after BI-01).

Property tests should generate domain-valid states via existing builders, not arbitrary objects that violate invariants; the engine's invariants are part of the contract.

---

## 5. Documentation standards

### 5.1 What is good

- Module-level comments explain purpose and ownership for most engine files.
- READMEs in `runner/`, `engine/`, `persistence/`, `providers/`, `season/`, `validity/`, and `tools/` give orientation.
- `api-manifest.json` and generated public facets make the exported surface explicit.
- Error-code conventions are documented at the top of `core/errors.ts`.

### 5.2 What to improve

- **Generic docstrings.** Hundreds of comments say "Structured X exchanged between Y callers" without adding information. Replace with invariants, ownership, and failure behavior. Keep comments; do not delete them.
- **Metric definitions.** Define `transcriptRounds`, `latencyMs`, `maxObservationChars`, `horizonDays`, and `navBasis` in one place with units and inclusion/exclusion rules.
- **Mode matrix.** `standard` vs `realism_v1`, `herd`/`cohort`/`individual`, `full`/`noisy`/`delayed`/`missing`, `direct`/`dispatcher`, snapshot `phase`/`nightly` — document which combinations are supported and which are comparable.
- **Integration status.** Mark test-only/public-only features explicitly in code (e.g. `@public-api`, `@wired-in-season`, `@test-only`) so the orphan check can distinguish intentional external APIs from dead code.
- **No plan references in source.** Source comments occasionally point to plan documents; that is fine for development history but should not be required to understand behavior. Keep behavioral comments self-contained.

---

## 6. Naming and API standards

### 6.1 Recommended conventions

| Kind | Convention | Notes |
|---|---|---|
| Files/modules | kebab-case or domain noun (`run-store.ts`, `crop-zones.ts`) | Existing style is good |
| Types/interfaces | PascalCase, noun phrase | Existing style is good |
| Functions | camelCase, verb phrase | Existing style is good |
| Constants | SCREAMING_SNAKE_CASE | Existing style is good |
| Wire fields | camelCase (current tool contract) with snake_case aliases at the boundary | Preserve aliases; normalize once |
| IDs | branded where possible (`core/ids.ts`) | Extend brands to tool args and run identities |
| Units | suffix with unit (`Cents`, `Kg`, `Mm`, `Pct`, `Ms`) | Already common; enforce in new fields |

### 6.2 Contract-change policy

- Tool names and JSON fields are an agent-facing contract. Add new names; do not silently rename.
- Ledger account IDs and catalog IDs are persisted contracts. Rename only with a migration and a comparability note.
- Result-record schema versions exist (`schemaVersion: 1` and `2`). Any field removal or basis change must bump the version and be treated as a benchmark comparability break.
- Keep `schemaVersion` explicit in every persisted artifact, not only in the type name.

### 6.3 Naming issues to resolve (without breaking wire contracts)

- `labour` vs `labor`: choose one for new code; document the mapping.
- `fertilise_field` tool vs `fertilizer` product/account: keep the tool name for compatibility, add a canonical alias in docs/registry.
- `transcriptRounds` → add `providerRounds` and `transcriptEntries`; keep the old field as a deprecated alias for one schema version.
- `maxObservationChars` → add `maxPromptChars` as the authoritative field; keep the old name in the window for compatibility.
- `provider: "harness"` → keep `provider` as the real provider and add `failureSource`/`harnessError`.
- `bundleHash` → document as terminal state hash, or add `terminalStateHash` and mark `bundleHash` deprecated.

---

## 7. Security and privacy standards

**Strengths**

- Path segments are URI-encoded and checked for traversal (`persistence/run-directory.ts:34-86`, `:255-275`).
- Archive manifests reject absolute paths, traversal, duplicate paths, and non-regular entries (`persistence/archive.ts:398-542`).
- Run locks use exclusive create, host/PID stale detection, and ownership-token verification (`run-directory.ts:135-253`).
- Atomic writes use temp + fsync + rename/link (`persistence/atomic-write.ts`).
- Structured logging redacts configured secrets (`logging.ts:33-85`).
- Public artifacts are checked for seed disclosure (`runner/results.ts:614-635`).
- Provider text redaction covers common token shapes and `Bearer` headers (`providers/types.ts:84-100`).

**Gaps**

- Provider classification does not receive configured secrets (EH-07).
- `recordHarnessFailure` stores the raw error message (`season/orchestration.ts:223`, `:255`) without redaction.
- Archive export materializes files in memory; a hostile/pre-bounded bundle is bounded, but a valid huge run can OOM (PF-06).
- `checkpointSqlite` writes during verification (EH-10).
- `assertPublicArtifactDisclosesNoSeed` only checks provided seed strings; callers must pass all operator seeds. The leaderboard/report writers call it with no seeds (`runner/results.ts:1137`; `season/reports.ts:287`), so the guard is weaker than it appears unless every seed is already stripped. Add the season's committed seeds to the check.
- `stripPrivateArtifactFields` uses a fixed key set; nested/serialized secrets with other names are not removed. Prefer explicit allowlists for public artifacts and a final redaction pass over canonical text.

---

## 8. Operational standards (without adding CI)

The repository already has a strong local `check` script (`package.json:15`):

```text
lint → file-size → function-size → types → arch → orphans → catalog →
realities:check → checklist:check → test
```

Recommended additions, all runnable locally:

```jsonc
{
  "check:benchmark": "bun test tests/benchmark",
  "check:long": "bun test tests/benchmark tests/golden --timeout 600000",
  "profile": "bun run scripts/validity-gates.ts --performance"
}
```

- Make `bun run check` include `check:benchmark` once the new tests exist.
- Keep runtime tests out of `check` if they require live providers; mock providers must cover provider behavior.
- Add a `benchmark:smoke` that runs a 2-day season with the scripted provider and asserts manifest/card/leaderboard consistency.
- Document that `bun run check` is the local gate; do not introduce hosted CI (per the audit request).

---

## 9. Best-practice checklist

| Practice | Status | Action |
|---|---|---|
| Strict types, no `any` | Pass | Keep; extend to a typed tool-result union |
| Explicit module boundaries | Partial | Add runner/persistence port; enforce no cycles |
| Immutable state transitions | Pass with caveat | Fix class clone; never mutate engine state in place |
| Deterministic time/RNG | Pass | Use `performance.now()` only for metrics, never engine behavior |
| Schema validation at boundaries | Partial | Normalize before validate; replace permissive generated schemas |
| One error taxonomy | Partial | Thread secrets; classify context overflow; scope harness faults |
| No silent failures | Partial | Aggregate cleanup errors; record aborted attempts |
| Evidence completeness | Partial | Persist response/finishReason/usage; reconcile manifest/card |
| Long-horizon correctness | Gap | Fix snapshot retention and sleep horizon |
| Concurrency isolation | Partial | Per-run caches; no module-global stats in scored paths |
| Performance measurement | Partial | Separate engine/provider/persistence/tool timing |
| Documentation | Partial | Replace generic comments with invariants |
| Naming consistency | Partial | Add glossary and deprecated aliases |
| Test depth | Strong but incomplete | Add benchmark regression suite |

---

## 10. Final recommendation

The codebase's engineering culture is visible in its determinism, strict typing, and validation. The highest-value standards work is not a style rewrite; it is making the benchmark boundary as rigorous as the engine:

1. One immutable opening state and one authoritative score.
2. One absolute-day horizon authority.
3. One attempt evidence record that feeds card, manifest, and leaderboard.
4. One preflight service and one provider scheduler.
5. One per-run cache/grid ownership model.
6. One clear module boundary between runner, persistence, and season.

Those six invariants would remove most of the high-severity findings in this audit while preserving every existing capability.
