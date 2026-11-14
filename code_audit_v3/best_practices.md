# Coding Best Practices & Standards

## Strengths worth preserving

FarmBench is not a typical loosely typed JavaScript project. The following
practices are already in place and should survive refactoring:

### Strict, modern TypeScript

`tsconfig.json` enables `strict`, `noUncheckedIndexedAccess`,
`exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`,
and `verbatimModuleSyntax`. Biome enforces `noExplicitAny`, and the codebase
contains **zero explicit `any` types** and **zero `@ts-ignore` /
`@ts-expect-error` escapes**.

This is the main reason the audit can make precise structural claims: the type
system is not being bypassed.

### Determinism by construction

The state-changing engine code does not use `Math.random` or wall-clock time.
Seeded, stream-addressed draws come from `core/rng.ts`; canonical serialization
and hashing come from `core/canonical.ts`. Calendar arithmetic, IDs, money, and
units have dedicated deterministic primitives.

### Safe economic primitives

- Money is integer cents with safe-integer checks (`core/money.ts`).
- Rounding is explicit half-even (`roundHalfEvenRatio`, `applyRatioHalfEven`).
- The ledger asserts balanced postings (`engine/ledger.ts`).
- NAV has holding and forced-liquidation bases and reconciliation helpers
  (`engine/scoring.ts`).

### Catalog validation as a boundary

TypeBox schemas plus a shared Ajv instance (`catalog/validate.ts`) validate
catalog JSON, cross-references, tool result records, and conduct profiles.
Catalog-to-file ID checks prevent silent file/config mismatches.

### Architecture and operational safety

`scripts/check-architecture.ts` prevents engine imports of outer layers. Run
directories encode path segments, archives validate traversal-safe paths,
writer locks are explicit, and provider diagnostics redact known secret shapes.

These are meaningful engineering assets. The recommendations below are about
closing remaining gaps, not replacing the foundations.

## BP-01 — Validation coverage is uneven at trust boundaries

**Severity: High for tool inputs; Medium for persistence**

The project has a good validation story for catalogs and result records, but
not for the inputs that an agent actually controls:

- only 3 of 237 tools declare an `inputSchema`;
- `validateToolArgs` returns `{ ok: true }` when a tool has no schema
  (`runner/tool-validation.ts:37-56`);
- handlers then use permissive readers that fallback to empty strings or zero
  (`tools/registry-types.ts:78-80`, `:163-170`).

This means a mistyped argument is often silently interpreted as a different
valid command. That is worse than a validation error because it produces
plausible benchmark data from the wrong action.

**Before:**

```ts
const productId = stringArg(input, 'productId'); // '' on missing/wrong type
const quantity = numberArg(input, 'quantity', 0); // 0 on missing/wrong type
```

**After:**

```ts
// A required, typed reader throws/rejects at the boundary.
const productId = requiredString(input, 'productId');
const quantity = requiredPositiveNumber(input, 'quantity');

// Or better: validate the whole call against a TypeBox schema before invoke.
const args = parseToolArgs(plantFieldArgsSchema, rawArgs); // VALIDATION_ERROR
```

Migration strategy:

1. Add schemas to all mutation tools first (money, inventory, work orders,
   livestock, land).
2. Add a registry contract test that every non-placeholder tool has a closed
   schema.
3. Replace `stringArg`/`numberArg` in mutation handlers with required readers.
4. Keep permissive readers only for genuinely optional, backward-compatible
   fields, and document the default behavior.

## BP-02 — CLI parsing is duplicated across commands

**Severity: Medium**

`cli/args.ts` provides a clean spec-table parser, but `season/cli.ts` and the
human-baseline subcommands use bespoke loops with their own unknown-option,
missing-value, and positive-integer handling. `season/cli.ts` alone contains
about 80 conditionals, largely for flag parsing and validation.

Consequences:

- error strings drift between commands;
- new flags are added in two or three places;
- the shared parser's guarantees do not apply to the most complex command.

**Before:**

```ts
for (let index = 0; index < args.length; index += 1) {
  const argument = args[index];
  if (argument !== '--season' && argument !== '--provider' && ...) {
    writeError(`Unknown season option: ${argument}`);
    return null;
  }
  // repeat parsing for --runs, --days, --max-parallel, ...
}
```

**After:**

```ts
// Extend the shared parser with repeatable/collecting specs.
const SEASON_SPECS = [
  stringFlag('--season', 'seasonId', 128, '...'),
  enumFlag('--provider', 'provider', ['mock', 'scripted', 'openrouter', 'ollama'], '...'),
  intFlag('--runs', 'runs', 1, 101),
  intFlag('--days', 'days', 1, 3650),
  repeatableStringFlag('--model', 'models'),
  repeatableStringFlag('--seed', 'seeds'),
] as const;

const parsed = parseCliOptions(args, 'season', SEASON_SPECS);
```

The existing note in `season/cli.ts` explains why repeatable flags are
bespoke. The right fix is to add a collecting flag type to the shared parser,
not to keep a second parser indefinitely.

## BP-03 — Some engine behavior depends on process environment

**Severity: Medium**

`engine/facade.ts:231-234` reads `process.env.FARMBENCH_VALIDATE` inside
`endPhase`:

```ts
const validate =
  options.validate ??
  (process.env.FARMBENCH_VALIDATE === 'always' ||
    run.state.clock.phase === 'night');
```

This makes an engine call depend on ambient process state, which weakens the
otherwise strong determinism boundary. The same run can validate on one
machine and not another, and a validation failure is indistinguishable from a
gameplay failure at the call site.

**After:**

```ts
export interface RunTickOptions {
  readonly validate?: boolean;
  readonly validateAlways?: boolean;
}

// Resolve the policy at run creation or CLI parsing, not inside the engine.
const validate = options.validate ?? (run.validateAlways || run.state.clock.phase === 'night');
```

Add `FARMBENCH_VALIDATE` to the validated settings schema if it remains an
operator knob, and thread the resolved boolean through `FarmRun` or the
session rather than reading the environment mid-tick.

## BP-04 — Resource ownership is implicit in persistence APIs

**Severity: Medium (High when the managed path is wired)**

`createManagedRun` returns `OpenedRun` with a store and lock
(`persistence/run-manager.ts:34-44`). `finishManagedRun` and `failManagedRun`
return a record without closing the store or releasing the lock. There is no
`close()` helper on `OpenedRun`. Every caller must remember to do both, in the
right order, even on error.

This is a classic RAII/disposable-resource gap. It becomes a real leak as soon
as the season path starts creating one managed run per attempt.

**Before:**

```ts
const opened = await createManagedRun(...);
const record = await finishManagedRun(...);
// caller must remember opened.store.close() and opened.lock.release()
```

**After:**

```ts
export interface OpenedRun extends AsyncDisposable {
  readonly directory: string;
  readonly identity: RunIdentity;
  readonly store: RunStore;
}

// Bun/Node 20+:
await using opened = await createManagedRun(...);
const record = await finishManagedRun(...);
// disposal closes the store and releases the lock exactly once
```

If `AsyncDisposable` is not desired, expose:

```ts
await opened.close(); // idempotent, releases lock then closes store
```

and make `finishManagedRun`/`failManagedRun` accept and release the handle, or
document explicitly that they do not.

## BP-05 — Public barrels are hand-maintained and too broad

**Severity: Medium**

`index.ts` and `public-engine.ts` are large manual export lists. The intent
(explicit allow-list) is sound, but the implementation is fragile and exposes
engine internals as public API. It also makes circular-import debugging harder
because nearly every module can be reached through one barrel.

**After:**

```ts
// index.ts
export * from './public/engine.ts';
export * from './public/runner.ts';
export * from './public/season.ts';
export * from './public/providers.ts';
```

Add a generated manifest test:

```ts
expect(publicApiManifest()).toEqual(readCommittedManifest());
```

The manifest should record `exportName -> declaringModule -> kind` and fail CI
when a public name is added, removed, or moved without review.

## BP-06 — Persistence decoders are structural, not schema-complete

**Severity: Medium**

`parsePersistedState` checks clock, finance, ledger.postings, inventory, fields,
workOrders, events, and livestock (`persistence/persisted-json.ts:60-77`), then
casts to `FarmState`. It does not validate optional seams, nested shapes, or
required arrays such as scheduled/obligations/notices. A malformed or legacy
state can pass the structural guard and fail later inside the engine.

Similarly, `readRunScore` calls `JSON.parse` and a minimal score parser
(`run-store.ts:450-464`); it does not reuse `validateRunResultRecord` or
`assertNavBreakdownReconciles`.

**Before:**

```ts
const state = parsePersistedState(JSON.parse(row.state_json));
```

**After:**

```ts
const parsed = decodeJson(row.state_json, 'state snapshot'); // typed SyntaxError
const state = FarmStateSchema.decode(parsed);                // full boundary
assertNavBreakdownReconciles(computeNav(state), 'persisted state');
```

Use a single persisted-state schema or a validated decoder at the storage
boundary. Keep the state hash check as a second, independent tamper check.

## BP-07 — Error taxonomy is good but not enforced in tool results

**Severity: Medium**

`core/errors.ts` has a clear convention (TypeError = wrong shape, RangeError =
out-of-domain, FarmBenchError = domain rejection, bare Error = invariant).
`tools/tool-codes.ts` has a separate inventory, but tool results are typed as
plain `string` and the classification helpers are unused.

Recommendations:

- Type `ToolInvocationResult.code` as `ToolResultCode`.
- Make `classifyToolError` distinguish agent-input errors from programming
  errors with a dedicated `ToolInputError` class rather than mapping every
  `TypeError`/`RangeError` to `VALIDATION_ERROR`.
- Reuse the canonical tool-error taxonomy at the dispatcher boundary.
- Add a test that a new code literal in a handler fails unless registered.

See `error_handling.md` for the harness-error consequence.

## BP-08 — Tool registration conventions are strong, but partial implementations leak

**Severity: Medium**

The registry has good conventions: ordered entries, one name index, phase
index, one dry-run wrapper, one placeholder system, and a pinned tool-name
inventory. However:

- `providerVisibleTools` excludes placeholders, while `availableTools(session)`
  (returned in envelopes) includes them;
- `buildDayPrompt` filters placeholders but the envelope's `availableTools`
  does not;
- dry-run previews expose full state;
- only three input schemas exist.

The conventions should be applied end-to-end: one `ToolView` projection that is
used for prompts, native schemas, envelopes, and dry-run output. A tool should
have a single declaration with `inputSchema`, `outputSchema`, `visibility`,
`readOnly`, and `agentSafe` metadata, and every projection should derive from
that declaration.

## BP-09 — Import organization is inconsistent

**Severity: Low**

Several files import after declarations (see `code_smells.md` CS-08). This is
valid ESM but defeats import sorting and can hide cycles. Enable Biome's
organize-imports in CI and move all imports to the top. Keep the few intentional
re-export modules explicit rather than mixing re-exports into function files.

## BP-10 — Constants and units should have one home

**Severity: Medium**

The repeated `DAYS_PER_CROP_YEAR`, `365`, and `1460` values are both a DRY
issue and a units issue. `core/units.ts` and `core/calendar.ts` are the natural
owners; `runner/limits.ts` can re-export for compatibility. Add derived
constants (`TICKS_PER_PHASE`, `TICKS_PER_CROP_YEAR`) and use them in event
probability conversion, input-market ETA, grid-tick, and observation windows.

Before/after example:

```ts
// Before: each module invents its own year length
const DAYS_PER_CROP_YEAR = 365;
const pTick = 1 - (1 - pYear) ** (1 / 1460);

// After
import { DAYS_PER_CROP_YEAR, TICKS_PER_CROP_YEAR } from '../core/calendar.ts';
const pTick = 1 - (1 - pYear) ** (1 / TICKS_PER_CROP_YEAR);
```

## BP-11 — Configuration has three competing surfaces

**Severity: Medium**

Runtime configuration currently arrives through:

1. `settings.ts` environment parsing (validated);
2. direct `process.env` reads (`engine/facade.ts`, `season/orchestration.ts`);
3. CLI flags and bespoke option objects.

`FARMBENCH_SEED_MODE` is parsed but unused; `FARMBENCH_MAX_PARALLEL_RUNS` is
parsed by settings but also re-read directly in orchestration with a different
parser; `FARMBENCH_LOG_LEVEL` is only used by `smoke`; `FARMBENCH_OBSERVABILITY`
and `FARMBENCH_PERTURBATION` are ignored by season.

Consolidate into one resolved `RunSettings` object that is passed explicitly to
the runner and engine. The CLI may override environment values, but no module
should read `process.env` directly except `settings.ts`.

## BP-12 — Verification gates are broad but incomplete

**Severity: Low**

The repository already has strong gates (`lint`, `types`, architecture, orphan
modules, catalog, realities, checklist, tests) and golden comparability
requirements. Gaps relevant to this audit:

- no function-level complexity cap (only a 1,500-line file cap);
- no contract test that every tool has an input schema;
- no test that every `get_*` output obeys observability;
- no test that a sealed manifest/result verifies its fingerprint;
- no test that all accepted tool result codes are in the inventory;
- security/validity scripts are not part of `bun run check` (they are separate
  scripts).

Add these as targeted gates. They are cheap relative to another full season
run and directly protect the benchmark's credibility.

## BP-13 — Documentation comments are noisy and occasionally aspirational

**Severity: Low**

Many functions carry generated comments such as "Structured X exchanged between
X callers" or "Clamp.", which restate the signature. Meanwhile a few comments
describe behavior that is not implemented (timeout cancellation, manifest
non-overwrite, difficulty parcel physics, schema rollout).

Prefer comments that state invariants and enforcement points, for example:

```ts
/** Rejects invalid tool arguments before any handler runs. Contract: every
 *  non-placeholder tool must declare a closed inputSchema; see
 *  registry-schema.test.ts. */
```

and remove comments that only repeat the function name. This is low priority
but improves review signal.

## Best-practices scorecard

| Area | Current grade | Notes |
|---|---|---|
| Type safety | Strong | Strict flags, no `any`, disciplined unknown handling. |
| Determinism | Strong in engine | Seeded RNG and canonical hashing; facade env read is the main exception. |
| Input validation | Weak at tool boundary | 3/237 schemas, silent defaults in handlers. |
| Modularization | Mixed | Good domain files; giant closures and two execution paths. |
| API design | Mixed | Explicit allow-lists but oversized manual barrels and dead public functions. |
| Resource handling | Mixed | Good atomic writes/locks; managed-run ownership and archive memory need work. |
| Error taxonomy | Good concept, weak enforcement | Stable codes exist; tool result type is `string` and classification is unused. |
| Testing/gates | Good breadth, missing contracts | Add schema, observability, seal, code-inventory, and complexity gates. |
| Documentation | Mixed | Strong high-level comments; some drift and generated noise. |
